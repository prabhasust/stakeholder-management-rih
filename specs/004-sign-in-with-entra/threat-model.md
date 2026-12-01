# Threat model — F-004 Sign-in with Entra ID (D04)

**Status**: Draft for the security lead at G3. Each threat has a control and a test with a pass and a fail
criterion. Test files are proposals for the tasks stage.

## Scope and data flows

Components: web app (`apps/web`), backend-for-frontend (`services/bff`), CON-01
(`connectors/entra-directory`), identity mock (`mocks/identity`), mock-control (F-002), directory generator
(`data/synthetic/directory`). External service: SYS-001 Entra ID (sandbox and live only; a person runs
sandbox).

Trust boundaries:

- **TB1** Browser ↔ identity service (direct call, sign-in). Data: sign-in request, codes, tokens (`general-personal`, `security`).
- **TB2** Browser ↔ backend (`GET /api/me`). Data: bearer token, request identifier; reply is the user's own identity.
- **TB3** Backend ↔ identity service (issuer metadata and public keys). Public data.
- **TB4** CON-01 ↔ Graph directory. Data: service token, users, groups, memberships (`general-personal`).
- **TB5** Test runner ↔ mock-control and test-token operation (loopback, test only).
- **TB6** Generator ↔ person-supplied name list (repository input).

Data flows and sequences: `docs/architecture/architecture.md`, F-004 section.

## Security threats (STRIDE per element)

| ID | Element | Threat | L | I | Control | Test / evidence (pass ⇢ fail) | Owner |
|---|---|---|---|---|---|---|---|
| T-01 | Backend (TB2) | **S**poofing: forged or altered token | M | H | `jose` signature check against trusted keys only | `tests/unit/auth-decision.test.ts`: token with one changed signature character → 401 `token_signature_invalid`, no body data ⇢ fail if 200 | Tech lead |
| T-02 | Backend | Spoofing: valid token from another tenant (Gov-Sim, UST tenant) | M | H | One trusted issuer and `tid` from the profile | Integration: 25 Gov-Sim tokens and a Gov-Sim-issued token for an Evo-Sim account → 401 `token_wrong_issuer` ⇢ fail on any 200 | Security lead |
| T-03 | Backend | Spoofing: token meant for another service (confused deputy) | M | H | Audience must equal `backendAudience`; `scp` must hold `access_as_user` | Token with another audience (`audience` override) → 401 `token_wrong_audience`; token with no `scp` (`omitScope` override) → 401 `token_wrong_audience` ⇢ fail on 200 | Tech lead |
| T-04 | Backend | Spoofing: expired or replayed old token | M | M | `exp`/`nbf` with 60 s skew; check on every request | Token with `lifetimeSeconds: -120` → 401 `token_expired`; second request with the same valid token is checked again (spy counts two verifications) ⇢ fail if one | Tech lead |
| T-05 | Backend (sandbox/live) | Spoofing: mock token accepted outside simulated mode | L | H | Mode guard **before the signature check**, on the unverified `MOCK-KEY-` key identifier prefix and unverified `simulated` claim; it only refuses; start-up refusal of a loopback address in any profile address field in sandbox/live; the schema refuses `simulated` mode in a `client` environment | Backend with a sandbox fixture profile (non-loopback issuer, keys **unreachable**, as in a no-internet test run) → mock token 401 `mock_token_refused`, not 503 and not `token_signature_invalid`; the same with keys reachable → 401 `mock_token_refused`; start with a loopback `trustedIssuer`, `metadataUrl`, `tokenUrl` or `graphBaseUrl` (`localhost`, `127.0.0.2`, `[::1]`) in sandbox → profile refused; a profile with `mode: simulated` and `environment: client` → refused ⇢ fail if accepted, if the reason differs, or if started | Security lead |
| T-06 | Backend | **E**levation: account with no hub group gets in | M | H | Hub-group check (FR-034); missing `groups` claim refused | `no_hub_group` account → 403; token issued with the `omitGroupsClaim` override → 403 `group_claim_missing` ⇢ fail on 200 | Security lead |
| T-07 | Backend | **I**nformation disclosure: error detail or other users' data | L | M | Problem details with fixed titles; `/api/me` built from the caller's claims only; `Cache-Control: no-store` | Contract test validates every error body against `Problem` (no extra properties); `/api/me` for user A contains no `oid` of user B ⇢ fail otherwise | Tech lead |
| T-08 | Backend logs | Information disclosure: token, name or email in logs | M | M | Log entry built from an allow-list of fields | `tests/security/auth-log.test.ts`: capture stdout for all refusals; assert no `eyJ`, `@`, display name ⇢ fail on any match | Security lead |
| T-09 | Backend | **D**enial of service: request flood | M | M | `backend.rateLimit` (default 120 per minute per address, `/api/*` only) → 429 + Retry-After + `X-Request-Id`; header size limit 8192 | With the fixture profile's limit, request number limit+1 in a minute → 429 with `Retry-After` and `X-Request-Id`, and the web app shows the "busy" message; 9 KB header → 400 with `X-Request-Id` ⇢ fail otherwise | Tech lead |
| T-10 | Backend | Denial: identity service down blocks key fetch | M | M | Key fetch time limit; cached keys used; 503 when none | Mock `down` with empty cache → 503 `identity_unavailable`, no data ⇢ fail on 200 | Tech lead |
| T-11 | Web app (TB1) | Information disclosure: token stolen from storage | M | H | MSAL session storage only (FE-07); no token in URL, logs or analytics (FE-17); `guard_content.py` blocks localStorage tokens | `tests/security/web-token-storage.test.ts` scans built output for `localStorage` token use and for any `cacheLocation` value other than `sessionStorage` ⇢ fail on any `localStorage` token key, or on any `cacheLocation` other than `sessionStorage` (the intended `cacheLocation: "sessionStorage"` passes); e2e reads localStorage after sign-in and finds no token | Tech lead |
| T-12 | Web app | Spoofing: authorization code interception | L | H | PKCE S256; exact redirect URI checked by the identity service | Mock test: code redeemed with a wrong verifier → 400 `invalid_grant` ⇢ fail on token | Tech lead |
| T-13 | Web app | Information disclosure: earlier user's data after sign-out | M | M | `logoutRedirect` clears MSAL cache; app state cleared | e2e: user A signs out, user B signs in, page and session storage hold no trace of A ⇢ fail on any | Tech lead |
| T-14 | Web app | Secret or app-only permission in browser code | L | H | Public client only; GTE-SEC-01 scan | `tests/security/web-bundle-secrets.test.ts` scans built web app (SC-007) ⇢ fail on any secret pattern or `client_secret` | Security lead |
| T-15 | Web app | Partial access during sign-in faults | M | M | State `signed_in` only after `/api/me` 200; time limit | e2e per fault mode: no hub content element rendered ⇢ fail if rendered | Tech lead |
| T-16 | Web app (direct call) | Direct call to anything other than the identity service | L | M | Only `shared/direct/` imports MSAL; Vite proxy to backend only; CSP (F-011) | dependency-cruiser rule; Story 4 scenario 10 test: web app request to mock Graph path → 401 ⇢ fail on 200 | Architect |
| T-17 | CON-01 (TB4) | Elevation: permission wider than needed | M | H | One read-only permission, `Directory.Read.All` (ADR-003 option C, accepted for the UST pilot); the narrower pair `User.Read.All` + `GroupMember.Read.All` is a change to make before any client deployment; register entry; the web app requests no `User.Read` (CHK012) | `check_graph_scopes.py` passes; security lead review; web bundle scan finds no `User.Read` or Graph scope ⇢ fail if an unregistered scope appears or the browser requests a Graph scope | Security lead |
| T-18 | CON-01 | Information disclosure: credential in code or logs | L | H | `SecretStore` by name; diagnostics payload-free (F-002) | Secret scan; diagnostic test asserts no credential value ⇢ fail on match | Security lead |
| T-19 | CON-01 | **T**ampering: malformed or duplicated directory data trusted | M | M | Schema check per page; dedupe by `id`; no partial list | Fault tests `bad_data`, `duplicate` ⇢ fail on partial list or duplicate item | Tech lead |
| T-20 | CON-01 | Connector set to live by mistake | L | H | `selectConnectorMode`; `guard_content.py`; profiles human-owned | Unit: live in `simulation` environment throws ⇢ fail if it returns | Architect |
| T-21 | CON-01 | Data class sent to an unapproved target; target outside Australia | L | M | `data-class-filter`; location check | Unit: `sensitive` field dropped and logged; non-Australian location refused ⇢ fail otherwise | Tech lead |
| T-22 | Identity mock | Mock accepts a real token | L | H | `mock-token-verifier.ts` (own keys, own issuer) | Token signed by an unrelated key with a real-looking issuer → 401 ⇢ fail on 200 | Tech lead |
| T-23 | Identity mock | Mock ships or is imported by product code | L | H | dependency-cruiser `product-code-never-imports-mocks`; not in any build | Rule run in CI ⇢ fail on violation | Architect |
| T-24 | Mock-control / test tokens (TB5) | **R**epudiation/abuse: test tokens issued without control credential | L | M | F-002 run-bound credential | 401 without credential, 403 for another run ⇢ fail otherwise | Tech lead |
| T-25 | Local TLS | Private key of the loopback certificate committed | L | M | `.local/` git-ignored; secret scan | Test that `.gitignore` holds `.local/`; secret scan ⇢ fail on a key in a commit | Tech lead |
| T-26 | Generator (TB6) | Tampering: name list holds a real person's name | M | M | Person supplies the list; screening status recorded; not shown to a client until screened (decision 5) | Seed records `nameScreening.status`; F-036 blocks client showing ⇢ fail if status missing | Product owner |
| T-27 | Sign-in (TB1) | Bypass of the organisation's sign-in rules | L | H | No local account or second route (FR-001, FR-010); MFA by Conditional Access | e2e: the app offers no other sign-in control; IT-01 run by a person in sandbox ⇢ fail on any other route | Security lead |
| T-28 | Backend (TB3) | **D**enial of service: forged tokens with random key identifiers make the backend refetch the issuer's keys on every request | M | M | Refetch on an unknown `kid` at most once per `identity.keyRefetchCooldownSeconds` (default 30; `jose` `cooldownDuration`); key fetch time limit | 50 tokens signed with an unknown key and distinct random `kid` values within the cool-down → the key endpoint (the mock's request log) sees at most 1 refetch, and every token gets 401 `token_signature_invalid` ⇢ fail if more than 1 refetch, or any 200 | Tech lead |
| T-29 | Backend | **E**levation: a guest account of the trusted tenant (carries the trusted `tid`) in a hub group signs in, undoing the two-tenant refusal of Gov-Sim accounts | M | H | `acct` claim `1` → 403 `guest_account` before the hub-group check (FR-037); the optional claim `acct` confirmed on the real app registration in sandbox (DG-15) | `tests/integration/bff-refusals.test.ts`: a token for a hub-group account issued with the `guestAccount` override → 403 `not_allowed`, log reason `guest_account`, no body data; the same account without the override → 200 ⇢ fail on 200 for the guest, or on a refusal for the member | Security lead |
| T-30 | Seed loader (TB6) | **T**ampering: generated directory records used before a named person has reviewed them | M | M | `mocks/shared/seed-review-check.ts`: the loader refuses a seed whose review record is missing, pending, rejected, whose hash differs from the logged hash or whose `seedSha256` differs from the seed's hash (FR-033) | `tests/integration/identity-seed-review.test.ts`: seed with no record → mock not ready, plain message; record `outcome: pending` or a changed seed → refused; record `approved` with matching hashes → loads; a test fails if any caller other than the generator's own tests turns the check off ⇢ fail if a seed without an approved record loads | Product owner |

L = likelihood, I = impact (L/M/H).

## Privacy threats (LINDDUN)

| ID | Flow | Threat | Control | Test / evidence (pass ⇢ fail) | Owner |
|---|---|---|---|---|---|
| PV-01 | Sign-in logs | **Identifying**: logs name a person | `oid` only, no name or email (P-06, DG-03) | T-08 test, run also on the identity mock's request log after every refused sign-in (the account name typed into the sign-in page must not appear) ⇢ fail on any name or email | Security lead |
| PV-02 | Sign-in logs | **Linking**: logs across features join into a profile of a user's activity | Log only sign-in and refusals here; retention and access with F-008 | Review at F-008 | Compliance owner |
| PV-03 | `/api/me` | **Data disclosure**: user sees another user's identity | Claims of the caller only | T-07 test | Tech lead |
| PV-04 | Directory read (CON-01) | **Data disclosure**: more personal fields than needed | `$select` limited to eight user fields; no store | Contract test asserts the `$select` sent ⇢ fail on any other field | Tech lead |
| PV-05 | Seed | **Identifying**: invented name matches a real person | Name list from a person; screening status; decision 5 | Seed status check; F-048, F-036 | Product owner |
| PV-06 | Sign-in screens | **Unawareness**: user not told why they were refused | Plain-English messages per outcome | Component tests per message ⇢ fail on missing message | Tech lead |
| PV-07 | Directory data | **Non-compliance**: copy kept outside Entra | No store, no cache (P20) | Architecture review E12 | Architect |

## Connector and mock threats

Credential theft (T-18), wider scope (T-17), unapproved data class (T-21), live by mistake (T-20), mock
accepts a real token (T-22), mock ships (T-23). No webhook exists in F-004, so replayed webhooks do not apply.

## AI-specific threats

Not applicable: F-004 adds no AI behaviour. The seed reuses F-003 content the coding agent wrote under
WVR-002 and adds no agent-written prose (FR-033); E09 short check pending (DG-14).

## Residual risk

- Sandbox-only controls (MFA, Conditional Access, real throttling, group overage, the optional claim `acct`
  that marks a guest) are unproven until a person runs IT-01 and the sandbox suite (F-036). Until the `acct`
  claim is confirmed on the hub app registration (DG-15), a real guest account is not detected by the
  backend (T-29 is proved with a mock token only).
- **A copied token stays valid until it expires (decided, CHK016 option A).** Only the web app ends a
  session (sign-out or idle time-out); the backend holds no session and accepts any valid token on every
  request. A token copied out of the browser can be used until its lifetime ends. The identity mock's token
  lifetime equals `session.timeoutMinutes` (CHK017), which bounds the exposure to the time-out period; Entra
  ID's own lifetime and refresh behaviour are confirmed by a person in sandbox. Revisit when the app is
  hosted (F-011) and F-008 monitoring exists. Accepted by the product owner at G3 feedback #1.
- A sign-in refused by the identity service is recorded only in that service's own sign-in log (Entra ID's
  logs; the mock's request log in simulated mode), not by the backend (FR-011, CHK020). Sending those logs to
  monitoring is F-008.
- Until F-011 hosts the app, the Content Security Policy (FE-23) is not in force; local development only.

Accepted by: ____ (security lead, at G3)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |

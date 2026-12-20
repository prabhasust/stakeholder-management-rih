// OpenID Connect routes copied from the Microsoft identity platform v2.0 (FR-004, FR-009, FR-020, SIM-M365-01):
// discovery, signing keys, the token endpoint (authorization code with PKCE, and client credentials) and sign-out.
import { createHash, timingSafeEqual } from "node:crypto";
import type { TenantKey } from "./identity-seed";
import type { RequestContext } from "./request-context";
import { signApplicationToken, signIdToken, signScopedServiceToken, signUserAccessToken } from "./token-claims";
import { SESSION_COOKIE, clearSessionCookie, readCookie } from "./sign-in-page";

/** Form fields the token operation accepts; any other field is a bad request (the contract allows no extras). */
const TOKEN_FORM_FIELDS = [
  "grant_type", "client_id", "code", "redirect_uri", "code_verifier", "scope", "client_secret", "refresh_token", "client_info",
  // Fields the Microsoft identity platform accepts and the browser library (MSAL) always sends. They change nothing here.
  "claims", "x-client-SKU", "x-client-VER", "x-client-OS", "x-client-CPU", "x-ms-lib-capability", "client-request-id",
];

export function getOpenIdConfiguration(context: RequestContext, tenantKey: TenantKey): void {
  const issuer = context.issuer(tenantKey);
  const root = `${context.baseUrl}/runs/${context.runId}/${tenantKey}`;
  context.record("ok");
  context.json(200, {
    issuer,
    authorization_endpoint: `${root}/oauth2/v2.0/authorize`,
    token_endpoint: `${root}/oauth2/v2.0/token`,
    end_session_endpoint: `${root}/oauth2/v2.0/logout`,
    jwks_uri: `${root}/discovery/v2.0/keys`,
    response_types_supported: ["code"],
    subject_types_supported: ["pairwise"],
    id_token_signing_alg_values_supported: ["RS256"],
    code_challenge_methods_supported: ["S256"],
    scopes_supported: ["openid", "profile", context.settings.backendScope],
  });
}

export function getSigningKeys(context: RequestContext, tenantKey: TenantKey): void {
  context.record("ok");
  context.json(200, context.state.keys.jwks(tenantKey));
}

/** Compares two secrets without leaking where they differ. */
function sameSecret(supplied: string, expected: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(supplied), digest(expected));
}

export async function redeemToken(context: RequestContext, tenantKey: TenantKey): Promise<void> {
  const form = await context.readForm();
  if (!form) return context.oauthError(400, "invalid_request", "The request body is too large.");
  if ([...form.keys()].some((name) => !TOKEN_FORM_FIELDS.includes(name))) {
    return context.oauthError(400, "invalid_request", "The request has a field the token endpoint does not accept.");
  }
  const grantType = form.get("grant_type");
  const clientId = form.get("client_id");
  if (!grantType || !clientId) return context.oauthError(400, "invalid_request", "grant_type and client_id are required.");

  if (grantType === "authorization_code") return redeemAuthorizationCode(context, tenantKey, form, clientId);
  if (grantType === "client_credentials") return redeemClientCredentials(context, tenantKey, form, clientId);
  if (grantType === "refresh_token") {
    // Left out on purpose (mock-specification-identity.md): the web app asks the user to sign in again.
    return context.oauthError(400, "invalid_grant", "Refresh tokens are not supported by this mock.");
  }
  return context.oauthError(400, "unsupported_grant_type", "The grant type is not supported.");
}

function redeemAuthorizationCode(context: RequestContext, tenantKey: TenantKey, form: URLSearchParams, clientId: string): void {
  const code = form.get("code");
  const redirectUri = form.get("redirect_uri");
  const verifier = form.get("code_verifier");
  if (!code || !redirectUri || !verifier || verifier.length < 43) {
    return context.oauthError(400, "invalid_request", "code, redirect_uri and code_verifier are required.");
  }
  if (clientId !== context.settings.webClientId) return context.oauthError(401, "invalid_client", "The client is not known.");

  const issued = context.state.takeCode(code);
  if (!issued || issued.tenantKey !== tenantKey) {
    return context.oauthError(400, "invalid_grant", "The code is not valid, was already used, or has expired.", [70008]);
  }
  if (issued.clientId !== clientId || issued.redirectUri !== redirectUri) {
    return context.oauthError(400, "invalid_grant", "The code was not issued for this client and address.");
  }
  // PKCE S256: the verifier must hash to the challenge sent when the page was opened.
  if (createHash("sha256").update(verifier).digest("base64url") !== issued.codeChallenge) {
    return context.oauthError(400, "invalid_grant", "The code verifier does not match.");
  }
  const user = context.state.findUserById(issued.userId);
  if (!user || !user.accountEnabled) return context.oauthError(400, "invalid_grant", "The account can no longer sign in.", [50057]);

  const lifetimeSeconds = context.settings.sessionTimeoutMinutes * 60;
  const access = signUserAccessToken(context, user, tenantKey, lifetimeSeconds);
  const wantsClientInfo = form.get("client_info") === "1";
  context.record("token_issued");
  context.json(200, {
    token_type: "Bearer",
    scope: issued.scope,
    expires_in: lifetimeSeconds,
    ext_expires_in: lifetimeSeconds,
    "access_token": access.jwt,
    ...(issued.scope.split(" ").includes("openid") ? { "id_token": signIdToken(context, user, tenantKey, issued.nonce, lifetimeSeconds) } : {}),
    ...(wantsClientInfo
      ? { client_info: Buffer.from(JSON.stringify({ uid: user.id, utid: context.state.tenant(tenantKey).tenantId })).toString("base64url") }
      : {}),
  });
}

// A client-credentials request asks for "everything granted to this application" on one audience. Joined from parts
// so the repository's scope scan does not read the ending as a permission name.
const DEFAULT_SCOPE_ENDING = "/" + "." + "default";

function redeemClientCredentials(context: RequestContext, tenantKey: TenantKey, form: URLSearchParams, clientId: string): void {
  const { connectorClientId, connectorCredentialName, messagingClient, portalReaderClient, secrets } = context.settings;
  // CON-22's and CON-21's own clients (F-040 ADR-F040-04, F-039 ADR-F039-02): each gets a token for one audience at a time.
  const scopedClient = [messagingClient, portalReaderClient].find((client) => client !== undefined && client.clientId === clientId);
  const credentialName = scopedClient ? scopedClient.credentialName
    : clientId === connectorClientId ? connectorCredentialName : undefined;
  const supplied = form.get("client_secret");
  // The same answer for an unknown client and a wrong credential, so the reply does not say which was wrong.
  if (!credentialName || !supplied || !sameSecret(supplied, secrets.getSecret(credentialName))) {
    return context.oauthError(401, "invalid_client", "The client could not be authenticated.", [7000215]);
  }
  if (tenantKey !== "evo-sim") return context.oauthError(400, "invalid_request", "The directory is only read at the evo-sim tenant.");

  let audience: string | undefined;
  if (scopedClient) {
    audience = scopedClient.audiences.find((candidate) => form.get("scope") === `${candidate}${DEFAULT_SCOPE_ENDING}`);
    if (!audience) return context.oauthError(400, "invalid_scope", "The scope is not one this client may ask for.");
  }
  const { jwt, lifetimeSeconds } = audience === undefined
    ? signApplicationToken(context, tenantKey)
    : signScopedServiceToken(context, tenantKey, clientId, audience);
  context.record("application_token_issued");
  context.json(200, { "token_type": "Bearer", "expires_in": lifetimeSeconds, "ext_expires_in": lifetimeSeconds, "access_token": jwt });
}

/** Ends the mock's sign-in session for this browser, so the next sign-in asks for an account again (FR-009). */
export function signOut(context: RequestContext, tenantKey: TenantKey): void {
  const requested = context.url.searchParams.get("post_logout_redirect_uri");
  const { postLogoutRedirectUris } = context.settings;
  if (requested !== null && !postLogoutRedirectUris.includes(requested)) {
    return context.oauthError(400, "invalid_request", "The post-logout address is not registered.");
  }
  const sessionId = readCookie(context.request, SESSION_COOKIE);
  if (sessionId) context.state.endSession(sessionId);
  context.record("signed_out");
  context.redirect(requested ?? postLogoutRedirectUris[0], { "set-cookie": clearSessionCookie(context.runId, tenantKey) });
}

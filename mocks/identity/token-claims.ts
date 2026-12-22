// Builds the claims of the three kinds of token the identity mock signs (FR-004, FR-007, FR-037).
// Every token carries `simulated: true`, which the shared mock-token verifier and the backend's mock guard look for.
import type { RequestContext } from "./request-context";
import type { SeedUser, TenantKey } from "./identity-seed";

export const GRAPH_AUDIENCE = "https://graph.microsoft.com";
export const DIRECTORY_READ_ROLE = "Directory.Read.All";
const APPLICATION_TOKEN_LIFETIME_SECONDS = 3600;

export interface UserTokenOptions {
  tenantKey?: TenantKey;
  audience?: string;
  lifetimeSeconds?: number;
  omitScope?: boolean;
  omitGroupsClaim?: boolean;
  guestAccount?: boolean;
  /** F-039 (ADR-F039-03): the client the token is issued to. `power-app` needs the mock's `powerAppClientId`. Default `web-app`. */
  clientApp?: "web-app" | "power-app";
  /** F-029 (CR-F029-05): issue the token to this client; the caller has checked it is one the mock knows. */
  clientId?: string;
  /** F-029 (CR-F029-05): issue a token with no `azp`, so a test can show a caller with no client is refused. */
  omitClient?: boolean;
}

/** The client a user token is issued to: the one asked for, else F-039's Power App client, else the web client. */
function clientOf(context: RequestContext, options: UserTokenOptions): string | undefined {
  if (options.omitClient) return undefined;
  if (options.clientId !== undefined) return options.clientId;
  return options.clientApp === "power-app" ? context.settings.powerAppClientId : context.settings.webClientId;
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

/** Times for a token that lives `lifetimeSeconds`; a negative lifetime gives a token that has already expired. */
function timesFor(lifetimeSeconds: number): { iat: number; nbf: number; exp: number } {
  const exp = nowSeconds() + lifetimeSeconds;
  // `iat` and `nbf` stay in the past so an expired token is still a well-formed one.
  const iat = Math.min(nowSeconds(), exp - 60);
  return { iat, nbf: iat, exp };
}

/** The scope name the backend expects in `scp`: the part of `backendScope` after the audience. */
function scopeName(context: RequestContext): string {
  const { backendAudience, backendScope } = context.settings;
  return backendScope.startsWith(`${backendAudience}/`) ? backendScope.slice(backendAudience.length + 1) : backendScope;
}

/** Signs an access token for a user, with the overrides the backend refusal tests need. */
export function signUserAccessToken(
  context: RequestContext,
  user: SeedUser,
  signInTenantKey: TenantKey,
  lifetimeSeconds: number,
  options: UserTokenOptions = {},
): { jwt: string; expiresAt: number; tenantKey: TenantKey } {
  const tenantKey = options.tenantKey ?? signInTenantKey;
  const times = timesFor(lifetimeSeconds);
  const claims: Record<string, unknown> = {
    iss: context.issuer(tenantKey),
    aud: options.audience ?? context.settings.backendAudience,
    tid: context.state.tenant(tenantKey).tenantId,
    oid: user.id,
    sub: user.id,
    name: user.displayName,
    preferred_username: user.userPrincipalName,
    acct: options.guestAccount ? 1 : 0,
    azp: clientOf(context, options),
    ver: "2.0",
    simulated: true,
    ...times,
  };
  if (!options.omitScope) claims.scp = scopeName(context);
  if (!options.omitGroupsClaim) claims.groups = context.state.groupIdsOf(user.id);
  return { jwt: context.state.keys.sign(tenantKey, claims), expiresAt: times.exp, tenantKey };
}

/** Signs the ID token the web client reads: audience is the client itself, and it carries the nonce. */
export function signIdToken(context: RequestContext, user: SeedUser, tenantKey: TenantKey, nonce: string | undefined, lifetimeSeconds: number): string {
  return context.state.keys.sign(tenantKey, {
    iss: context.issuer(tenantKey),
    aud: context.settings.webClientId,
    tid: context.state.tenant(tenantKey).tenantId,
    oid: user.id,
    sub: user.id,
    name: user.displayName,
    preferred_username: user.userPrincipalName,
    ...(nonce ? { nonce } : {}),
    ver: "2.0",
    simulated: true,
    ...timesFor(lifetimeSeconds),
  });
}

/** Signs the application token CON-01 uses: the one role `Directory.Read.All`, no user (ADR-003). */
export function signApplicationToken(context: RequestContext, tenantKey: TenantKey): { jwt: string; lifetimeSeconds: number } {
  return signServiceToken(context, tenantKey, context.settings.connectorClientId, GRAPH_AUDIENCE, { roles: [DIRECTORY_READ_ROLE] });
}

/** Signs the token of CON-22 or CON-21 for one audience: no user, no role and no `scp` (F-040 ADR-F040-04, F-039 ADR-F039-02). */
export function signScopedServiceToken(context: RequestContext, tenantKey: TenantKey, clientId: string, audience: string): { jwt: string; lifetimeSeconds: number } {
  return signServiceToken(context, tenantKey, clientId, audience, {});
}

function signServiceToken(
  context: RequestContext, tenantKey: TenantKey, clientId: string, audience: string, grants: { roles?: string[] },
): { jwt: string; lifetimeSeconds: number } {
  const jwt = context.state.keys.sign(tenantKey, {
    iss: context.issuer(tenantKey),
    aud: audience,
    tid: context.state.tenant(tenantKey).tenantId,
    oid: clientId,
    sub: clientId,
    appid: clientId,
    idtyp: "app",
    ...grants,
    ver: "2.0",
    simulated: true,
    ...timesFor(APPLICATION_TOKEN_LIFETIME_SECONDS),
  });
  return { jwt, lifetimeSeconds: APPLICATION_TOKEN_LIFETIME_SECONDS };
}

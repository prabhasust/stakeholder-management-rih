// The test-token operation issues a signed JWT for a seeded account with overrides, so every backend refusal has a
// test and no test signs its own JWT (FR-020, FR-037, SIM-MCK-04, research R-09). It needs the run's mock-control credential.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { TenantKey } from "./identity-seed";
import type { RequestContext } from "./request-context";
import { signUserAccessToken, type UserTokenOptions } from "./token-claims";

const REQUEST_FIELDS = ["userPrincipalName", "tenantKey", "audience", "lifetimeSeconds", "omitScope", "omitGroupsClaim", "guestAccount", "clientApp", "clientId", "omitClient"];
/** The shape of a client id, as in F-039's `CLIENT_ID`. */
const CLIENT_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
/** F-029: the assistant clients the mock can issue a token to, listed in a file so a test and the contract name the same ones. */
const ASSISTANT_CLIENT_IDS: string[] = (JSON.parse(readFileSync(join(__dirname, "assistant-clients.json"), "utf8")) as Array<{ clientId: string }>)
  .map((client) => client.clientId);
const ACCOUNT_NAME = /^[a-z0-9.]+@(evo-sim|gov-sim)\.example$/;
const DEFAULT_LIFETIME_SECONDS = 3600;

interface ParsedRequest {
  userPrincipalName: string;
  options: UserTokenOptions;
  lifetimeSeconds: number;
}

/** Checks the body against TestTokenRequest. Returns undefined when it does not match. */
function parseRequest(text: string): ParsedRequest | undefined {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return undefined;
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((name) => !REQUEST_FIELDS.includes(name))) return undefined;

  const { userPrincipalName, tenantKey, audience, lifetimeSeconds, omitScope, omitGroupsClaim, guestAccount, clientApp, clientId, omitClient } = value;
  if (clientApp !== undefined && clientApp !== "web-app" && clientApp !== "power-app") return undefined;
  // `clientApp`, `clientId` and `omitClient` each choose the client; two of them together contradict each other.
  if ([clientApp, clientId, omitClient].filter((choice) => choice !== undefined).length > 1) return undefined;
  if (clientId !== undefined && (typeof clientId !== "string" || !CLIENT_ID.test(clientId))) return undefined;
  if (typeof userPrincipalName !== "string" || userPrincipalName.length > 128 || !ACCOUNT_NAME.test(userPrincipalName)) return undefined;
  if (tenantKey !== undefined && tenantKey !== "evo-sim" && tenantKey !== "gov-sim") return undefined;
  if (audience !== undefined && (typeof audience !== "string" || audience.length < 1 || audience.length > 256)) return undefined;
  if (lifetimeSeconds !== undefined && (!Number.isInteger(lifetimeSeconds) || (lifetimeSeconds as number) < -86400 || (lifetimeSeconds as number) > 3600)) return undefined;
  for (const flag of [omitScope, omitGroupsClaim, guestAccount, omitClient]) if (flag !== undefined && typeof flag !== "boolean") return undefined;

  return {
    userPrincipalName,
    lifetimeSeconds: (lifetimeSeconds as number | undefined) ?? DEFAULT_LIFETIME_SECONDS,
    options: {
      tenantKey: tenantKey as TenantKey | undefined,
      audience: audience as string | undefined,
      omitScope: omitScope as boolean | undefined,
      omitGroupsClaim: omitGroupsClaim as boolean | undefined,
      guestAccount: guestAccount as boolean | undefined,
      clientApp: clientApp as "web-app" | "power-app" | undefined,
      clientId: clientId as string | undefined,
      omitClient: omitClient as boolean | undefined,
    },
  };
}

/** The caller has already passed the mock-control credential check. */
export async function issueTestToken(context: RequestContext): Promise<void> {
  const text = await context.readBody();
  const parsed = text === undefined ? undefined : parseRequest(text);
  if (!parsed) return context.controlError(400, "bad_request");
  // A Power App token needs the client the mock was started with; without it the request is refused, never issued as a web token.
  if (parsed.options.clientApp === "power-app" && !context.settings.powerAppClientId) return context.controlError(400, "bad_request");

  // A client the mock does not know is refused, so a test never gets a token for a client the hub has never heard of by mistake.
  const { clientId } = parsed.options;
  if (clientId !== undefined && clientId !== context.settings.webClientId && !ASSISTANT_CLIENT_IDS.includes(clientId)) {
    return context.controlError(400, "bad_request");
  }

  const user = context.state.findUserByPrincipalName(parsed.userPrincipalName);
  if (!user) return context.controlError(404, "not_found");
  // As sign-in does: a disabled account gets no token.
  if (!user.accountEnabled) return context.controlError(409, "conflict");

  const issued = signUserAccessToken(context, user, user.tenantKey, parsed.lifetimeSeconds, parsed.options);
  context.record("test_token_issued");
  context.json(201, {
    "accessToken": issued.jwt,
    expiresAt: new Date(issued.expiresAt * 1000).toISOString(),
    tenantKey: issued.tenantKey,
  });
}

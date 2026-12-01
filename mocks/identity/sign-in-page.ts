// The test-only sign-in page and the form it posts (FR-004, FR-032, NFR-001).
// It asks for an account name only: there is no password, so nothing that looks like a login can be mistaken
// for a real one. Every page carries the SIMULATED DATA marker.
import type { IncomingMessage } from "node:http";
import type { TenantKey } from "./identity-seed";
import type { RequestContext } from "./request-context";

export const SESSION_COOKIE = "MOCK-SESSION";
const SIGN_IN_FORM_FIELDS = ["action", "userPrincipalName", "signInRequest"];
const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);

/** The session cookie is scoped to one run and tenant, so two runs never share a sign-in. */
function cookiePath(runId: string, tenantKey: string): string {
  return `/runs/${runId}/${tenantKey}/`;
}

export function sessionCookie(runId: string, tenantKey: string, sessionId: string): string {
  return `${SESSION_COOKIE}=${sessionId}; Path=${cookiePath(runId, tenantKey)}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearSessionCookie(runId: string, tenantKey: string): string {
  return `${SESSION_COOKIE}=; Path=${cookiePath(runId, tenantKey)}; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

export function readCookie(request: IncomingMessage, name: string): string | undefined {
  const header = request.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return undefined;
}

/** Limits from the contract for each authorize parameter. Entra checks these before it shows anything. */
const AUTHORIZE_LIMITS: Record<string, { min?: number; max: number }> = {
  client_id: { min: 1, max: 64 },
  redirect_uri: { min: 1, max: 512 },
  scope: { min: 1, max: 1024 },
  state: { min: 1, max: 1024 },
  nonce: { max: 256 },
  code_challenge: { min: 43, max: 128 },
};

function signInPage(context: RequestContext, tenantKey: TenantKey, handle: string): string {
  const action = `/runs/${context.runId}/${tenantKey}/oauth2/v2.0/authorize`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in (simulated)</title>
<style>
  body { font-family: system-ui, sans-serif; color: #1a1a1a; background: #ffffff; margin: 0; }
  main { max-width: 28rem; margin: 3rem auto; padding: 0 1rem; }
  .marker { display: inline-block; background: #7a1f00; color: #ffffff; padding: 0.25rem 0.5rem; font-weight: 600; }
  label { display: block; margin: 1rem 0 0.25rem; }
  input[type=text] { width: 100%; box-sizing: border-box; padding: 0.5rem; border: 2px solid #1a1a1a; }
  button { margin: 1rem 0.5rem 0 0; padding: 0.5rem 1rem; border: 2px solid #1a1a1a; background: #ffffff; color: #1a1a1a; font-size: 1rem; }
  button.primary { background: #1a1a1a; color: #ffffff; }
</style>
</head>
<body>
<main>
  <p class="marker">SIMULATED DATA</p>
  <h1>Sign in with your organisation account</h1>
  <p>This is a test sign-in page. Enter the name of a test account. There is no password.</p>
  <form method="post" action="${escapeHtml(action)}">
    <input type="hidden" name="signInRequest" value="${escapeHtml(handle)}">
    <label for="userPrincipalName">Account name</label>
    <input type="text" id="userPrincipalName" name="userPrincipalName" autocomplete="off" maxlength="128">
    <button type="submit" name="action" value="sign_in" class="primary">Sign in</button>
    <button type="submit" name="action" value="cancel" formnovalidate>Cancel</button>
  </form>
</main>
</body>
</html>`;
}

/** The address to send the browser back to, with the answer in the query (or the fragment). */
function returnAddress(redirectUri: string, responseMode: "query" | "fragment", values: Record<string, string>): string {
  const target = new URL(redirectUri);
  const pairs = new URLSearchParams(values).toString();
  if (responseMode === "fragment") target.hash = pairs;
  else for (const [name, value] of Object.entries(values)) target.searchParams.set(name, value);
  return target.toString();
}

/** showSignInPage: checks the request as Entra does, then shows the page, or signs in at once if a session exists. */
export function showSignInPage(context: RequestContext, tenantKey: TenantKey): void {
  const query = context.url.searchParams;
  const get = (name: string) => query.get(name) ?? undefined;

  for (const [name, limit] of Object.entries(AUTHORIZE_LIMITS)) {
    const value = get(name);
    const missing = value === undefined || value.length === 0;
    if (missing && (limit.min ?? 0) > 0) return context.oauthError(400, "invalid_request", `The parameter ${name} is required.`);
    if (!missing && (value.length > limit.max || value.length < (limit.min ?? 0))) {
      return context.oauthError(400, "invalid_request", `The parameter ${name} is not the right length.`);
    }
  }
  const { settings } = context;
  // Neither of these two ever redirects: an unregistered address would send a code to a stranger.
  if (get("client_id") !== settings.webClientId) return context.oauthError(400, "invalid_request", "The client is not known.");
  const redirectUri = get("redirect_uri") as string;
  if (!settings.redirectUris.includes(redirectUri)) return context.oauthError(400, "invalid_request", "The return address is not registered.");
  if (get("response_type") !== "code") return context.oauthError(400, "invalid_request", "Only response_type=code is supported.");
  if (get("code_challenge_method") !== "S256") return context.oauthError(400, "invalid_request", "Only code_challenge_method=S256 is supported.");
  const responseMode = get("response_mode") ?? "query";
  if (responseMode !== "query" && responseMode !== "fragment") return context.oauthError(400, "invalid_request", "response_mode is not supported.");
  const prompt = get("prompt");
  if (prompt !== undefined && !["login", "select_account", "none"].includes(prompt)) {
    return context.oauthError(400, "invalid_request", "prompt is not supported.");
  }

  const request = {
    tenantKey,
    clientId: settings.webClientId,
    redirectUri,
    scope: get("scope") as string,
    state: get("state") as string,
    nonce: get("nonce"),
    codeChallenge: get("code_challenge") as string,
    responseMode,
    requestIdentifier: context.requestIdentifier,
  } as const;

  // Single sign-on, as Entra does it: a live session for this tenant signs the user in without the page,
  // unless the app asked for a fresh sign-in. signOut ends the session, so the next visit asks again (FR-009).
  const sessionId = readCookie(context.request, SESSION_COOKIE);
  const session = sessionId ? context.state.findSession(sessionId) : undefined;
  const sessionUser = session && session.tenantKey === tenantKey ? context.state.findUserById(session.userId) : undefined;
  if (sessionUser?.accountEnabled && prompt !== "login" && prompt !== "select_account") {
    const code = context.state.issueCode({ ...request, userId: sessionUser.id });
    context.record("signed_in_with_session");
    return context.redirect(returnAddress(redirectUri, responseMode, { code, state: request.state }));
  }
  if (prompt === "none") {
    context.record("login_required");
    return context.redirect(returnAddress(redirectUri, responseMode, { error: "login_required", error_description: "No sign-in session exists.", state: request.state }));
  }

  const handle = context.state.saveSignInRequest(request);
  context.record("page_shown");
  context.send(200, signInPage(context, tenantKey, handle), "text/html; charset=utf-8");
}

/** submitSignIn: signs the account in, or redirects with an Entra error. The account name is never logged. */
export async function submitSignIn(context: RequestContext, tenantKey: TenantKey): Promise<void> {
  const form = await context.readForm();
  if (!form) return context.oauthError(400, "invalid_request", "The request body is too large.");
  if ([...form.keys()].some((name) => !SIGN_IN_FORM_FIELDS.includes(name))) {
    return context.oauthError(400, "invalid_request", "The form has a field the sign-in page does not send.");
  }
  const action = form.get("action");
  const handle = form.get("signInRequest");
  const typedName = form.get("userPrincipalName") ?? "";
  if ((action !== "sign_in" && action !== "cancel") || !handle || typedName.length > 128) {
    return context.oauthError(400, "invalid_request", "The sign-in form is not valid.");
  }
  const request = context.state.findSignInRequest(handle);
  if (!request || request.tenantKey !== tenantKey) {
    return context.oauthError(400, "invalid_request", "The sign-in request is unknown or has expired.");
  }

  // The refusal is logged with the identifier of the page request, so the two lines can be matched (FR-011).
  const refuse = (outcome: string, description: string, errorCode?: number) => {
    context.state.record({ requestIdentifier: request.requestIdentifier, operationId: "submitSignIn", outcome, ...(errorCode === undefined ? {} : { errorCode }) });
    context.redirect(returnAddress(request.redirectUri, request.responseMode, {
      error: "access_denied",
      error_description: description,
      ...(errorCode === undefined ? {} : { error_codes: String(errorCode) }),
      state: request.state,
    }));
  };

  if (action === "cancel") return refuse("cancelled", "The user cancelled sign-in.");

  const user = context.state.findUserByPrincipalName(typedName);
  if (!user) return refuse("refused_unknown_account", "The account does not exist.", 50034);
  if (user.tenantKey !== tenantKey) return refuse("refused_other_tenant", "The account belongs to another tenant.", 50020);
  if (!user.accountEnabled) return refuse("refused_disabled_account", "The account is disabled.", 50057);

  const code = context.state.issueCode({ ...request, userId: user.id });
  const sessionId = context.state.startSession(user.id, tenantKey);
  context.state.record({ requestIdentifier: request.requestIdentifier, operationId: "submitSignIn", outcome: "signed_in" });
  context.redirect(returnAddress(request.redirectUri, request.responseMode, { code, state: request.state }), {
    "set-cookie": sessionCookie(context.runId, tenantKey, sessionId),
  });
}

// F-018 T063 (TS-34; FR-026, NFR-SEC-A07; Story 7 scenarios 2 and 6): single sign-on in the Teams tab. No Teams client
// is used: the spec plays Teams, offering the nested sign-in bridge MSAL looks for and answering it with the identity
// mock's tokens. Real Teams is a person's sandbox run (A-04).
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { webMode } from "./framework-support";
import { expectSignedInAs, identityOrigin, signInButtonName } from "./support";

test.skip(webMode() !== "simulated", "The identity mock plays the account Teams holds.");

const TAB_ADDRESS = "/?host=teams&theme=default&page=home";
const TEAMS_FAILED = "We couldn't sign you in through Teams. Sign in to continue.";
const user = singleRoleUser("engager");

/** A token from the identity mock for the user who is signed in to Teams. */
async function tokenForTeamsUser(request: APIRequestContext, audience?: string): Promise<string> {
  const reply = await request.post(`${identityOrigin}/runs/default/test-tokens`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_CONTROL_CREDENTIAL}` },
    data: { userPrincipalName: user.userPrincipalName, ...(audience ? { audience } : {}) },
  });
  expect(reply.status()).toBe(201);
  return ((await reply.json()) as { accessToken: string }).accessToken;
}

/**
 * Plays Teams for this page. `answer` is asked each time the hub wants a token; undefined means Teams could not sign
 * the user in.
 */
async function openAsTeamsTab(page: Page, answer: (method: string) => Promise<string | undefined>): Promise<void> {
  await page.exposeFunction("askTeamsForToken", async (method: string) => (await answer(method)) ?? null);
  await page.addInitScript((account) => {
    type Host = Window & { nestedAppAuthBridge?: unknown; askTeamsForToken: (method: string) => Promise<string | null> };
    const host = window as unknown as Host;
    const listeners: Array<(message: string) => void> = [];
    const reply = (message: object) => listeners.forEach((listener) => listener(JSON.stringify(message)));
    host.nestedAppAuthBridge = {
      addEventListener: (_name: string, listener: (message: string) => void) => listeners.push(listener),
      removeEventListener: () => {},
      postMessage: async (text: string) => {
        const { method, requestId } = JSON.parse(text) as { method: string; requestId: string };
        if (method === "GetInitContext") return reply({ requestId, success: true, initContext: { sdkName: "teams-sim", sdkVersion: "1" } });
        const token = await host.askTeamsForToken(method);
        if (token === null) return reply({ requestId, success: false, error: { status: "PERSISTENT_ERROR" } });
        reply({
          requestId, success: true, account,
          token: { access_token: token, id_token: token, expires_in: 3600, scope: "openid profile" },
        });
      },
    };
  }, {
    environment: new URL(identityOrigin).host, homeAccountId: "teams-sim-account", localAccountId: "teams-sim-account",
    tenantId: "0e5a1000-0000-5000-8000-000000000001", username: user.userPrincipalName, name: user.displayName,
  });
  await page.goto(TAB_ADDRESS);
}

/** The paths of the backend requests the page makes, with the Authorization header of each. */
function recordBackendRequests(page: Page): Array<{ path: string; authorization: string | undefined }> {
  const seen: Array<{ path: string; authorization: string | undefined }> = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/api/")) seen.push({ path: pathname, authorization: request.headers().authorization });
  });
  return seen;
}

test("the tab signs the Teams user in with no sign-in page, and the hub acts as that user", async ({ page, request }) => {
  const token = await tokenForTeamsUser(request);
  const backend = recordBackendRequests(page);
  await openAsTeamsTab(page, async () => token);

  await expectSignedInAs(page, user.displayName as string);
  await expect(page.getByRole("button", { name: signInButtonName })).toHaveCount(0);
  await expect(page.getByTestId("teams-bar")).toBeVisible();
  expect(backend.length).toBeGreaterThan(0);
  expect([...new Set(backend.map((call) => call.authorization))]).toEqual([`Bearer ${token}`]);
});

test("when Teams cannot sign the user in, a plain message and Sign in show, with no record or count", async ({ page, request }) => {
  let teamsWorks = false;
  const backend = recordBackendRequests(page);
  await openAsTeamsTab(page, async () => (teamsWorks ? tokenForTeamsUser(request) : undefined));

  await expect(page.getByText(TEAMS_FAILED, { exact: true })).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  expect(backend).toEqual([]);

  // "Sign in" asks Teams again, this time with Teams' own prompt.
  teamsWorks = true;
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expectSignedInAs(page, user.displayName as string);
});

test("a token meant for another application is refused, and nothing of the hub shows", async ({ page, request }) => {
  const token = await tokenForTeamsUser(request, "api://00000000-0000-4000-8000-0000000000ff");
  const statuses: number[] = [];
  page.on("response", (response) => {
    if (new URL(response.url()).pathname.startsWith("/api/")) statuses.push(response.status());
  });
  await openAsTeamsTab(page, async () => token);

  await expect(page.getByText("We could not confirm your sign-in. Please sign in again.")).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  expect([...new Set(statuses)]).toEqual([401]);
});

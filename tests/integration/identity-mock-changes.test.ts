// T011 (TS-F009-MCK-01 to MCK-03; FR-014 to FR-016, SIM-MCK-04, -06, -07, -15, SIM-M365-01, -04, -05, NFR-INT-10):
// the identity mock 1.1.0 additions. The Graph copy returns account state only, the change route applies one joiner,
// mover or leaver step on a mock-control credential alone, every change is logged and undone by a reset, and the status
// page says what simulation cannot prove. Uses the small test seed, so it needs no reviewed pack seed.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MOCK_VERSION } from "../../mocks/identity/status-route";
import { bearer, issueToken, startBackendForTest } from "../helpers/backend-harness";
import {
  CONNECTOR_CLIENT_ID, CONNECTOR_CREDENTIAL_VALUE, formBody, readClaims, startIdentityMockForTest, type IdentityMockHarness,
} from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, NON_HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";

const HUB_USER = miniAccountObjectId(1);
const NO_HUB_GROUP_USER = miniAccountObjectId(2);
const DISABLED_LEAVER = miniAccountObjectId(3);
const UNKNOWN_USER = "0e5a1000-0000-5000-8000-0000000001ff";
const HUB_USER_NAME = "test.user01@evo-sim.example";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });
const PERSONA = "MOCK-TEST-PERSONA";
beforeEach(() => { expect(identity.manager.reset("default", PERSONA)).toBe(true); });

const graph = (path: string) => `/runs/default/graph/v1.0${path}`;

/** A Graph application token from the mock's token endpoint, as CON-01 gets one. */
async function applicationToken(): Promise<string> {
  const reply = await identity.request("/runs/default/evo-sim/oauth2/v2.0/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: formBody({ grant_type: "client_credentials", client_id: CONNECTOR_CLIENT_ID, client_secret: CONNECTOR_CREDENTIAL_VALUE, scope: "https://graph.microsoft.com/.default" }),
  });
  expect(reply.status).toBe(200);
  return reply.json()["access_token"] as string;
}

async function readGraph(path: string) {
  return identity.request(graph(path), { headers: bearer(await applicationToken()) });
}

/** Every member of a group, following each next link, as `{id, accountEnabled}` pairs. */
async function memberAccounts(groupId: string, top = 1): Promise<Array<Record<string, unknown>>> {
  const token = await applicationToken();
  const members: Array<Record<string, unknown>> = [];
  let next: string | undefined = graph(`/groups/${groupId}/members?$select=id,accountEnabled&$top=${top}`);
  while (next) {
    const reply = await identity.request(next, { headers: bearer(token) });
    expect(reply.status).toBe(200);
    members.push(...(reply.json().value as Array<Record<string, unknown>>));
    next = reply.json()["@odata.nextLink"] as string | undefined;
  }
  return members;
}

function applyChange(body: Record<string, unknown>, authorization = `Bearer ${identity.controlCredential}`) {
  return identity.request("/runs/default/directory-changes", {
    method: "POST",
    headers: { authorization, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const changeLogLines = () => identity.mock.stateFor("default").readRequestLog().filter((entry) => entry.operationId === "applyDirectoryChange");

describe("TS-F009-MCK-01 the Graph copy of the member and user reads (SIM-M365-01, SIM-M365-04)", () => {
  it("TS-F009-MCK-01 FR-015 returns the members page by page, with id and accountEnabled only", async () => {
    const members = await memberAccounts(HUB_GROUP_ID);
    // The test seed's hub group holds the active hub user and the disabled leaver: two pages of one.
    expect(members).toEqual([
      { "@odata.type": "#microsoft.graph.user", id: HUB_USER, accountEnabled: true },
      { "@odata.type": "#microsoft.graph.user", id: DISABLED_LEAVER, accountEnabled: false },
    ]);
  });

  it("TS-F009-MCK-01 FR-015 returns one user's id and accountEnabled, and 404 in the Graph format for an unknown user", async () => {
    const found = await readGraph(`/users/${DISABLED_LEAVER}?$select=id,accountEnabled`);
    expect(found.status).toBe(200);
    const { "@odata.context": context, ...account } = found.json();
    expect(typeof context).toBe("string");
    expect(account).toEqual({ id: DISABLED_LEAVER, accountEnabled: false });

    const missing = await readGraph(`/users/${UNKNOWN_USER}?$select=id,accountEnabled`);
    expect(missing.status).toBe(404);
    expect(missing.json().error.code).toBe("Request_ResourceNotFound");
  });

  it("TS-F009-MCK-01 FR-015 refuses a user read with any other $select", async () => {
    const reply = await readGraph(`/users/${HUB_USER}?$select=id,displayName`);
    expect(reply.status).toBe(400);
    expect(reply.json().error.code).toBe("BadRequest");
  });
});

describe("TS-F009-MCK-01 the change operation (FR-014, SIM-MCK-04, SIM-MCK-06, SIM-MCK-15)", () => {
  it("TS-F009-MCK-01 FR-014 disable_account shows in the next user read, is logged, and a reset undoes it", async () => {
    const reply = await applyChange({ directoryObjectId: HUB_USER, change: "disable_account" });
    expect(reply.status).toBe(200);
    expect(reply.json()).toMatchObject({ applied: true, directoryObjectId: HUB_USER, change: "disable_account", accountEnabled: false, groupIds: [HUB_GROUP_ID] });
    expect((await readGraph(`/users/${HUB_USER}?$select=id,accountEnabled`)).json().accountEnabled).toBe(false);
    expect(changeLogLines()).toHaveLength(1);

    expect(identity.manager.reset("default", PERSONA)).toBe(true);
    expect((await readGraph(`/users/${HUB_USER}?$select=id,accountEnabled`)).json().accountEnabled).toBe(true);
    expect(changeLogLines()).toEqual([]);
  });

  it("TS-F009-MCK-01 FR-014 enable_account turns a disabled account back on", async () => {
    const reply = await applyChange({ directoryObjectId: DISABLED_LEAVER, change: "enable_account" });
    expect(reply.json()).toMatchObject({ applied: true, accountEnabled: true });
    expect((await readGraph(`/users/${DISABLED_LEAVER}?$select=id,accountEnabled`)).json().accountEnabled).toBe(true);
  });

  it("TS-F009-MCK-01 FR-014 add_membership shows in the members read and in the next token's groups claim", async () => {
    const reply = await applyChange({ directoryObjectId: NO_HUB_GROUP_USER, change: "add_membership", groupId: HUB_GROUP_ID });
    expect(reply.json()).toMatchObject({ applied: true, groupIds: [HUB_GROUP_ID, NON_HUB_GROUP_ID].sort() });
    expect((await memberAccounts(HUB_GROUP_ID, 10)).map((member) => member.id)).toContain(NO_HUB_GROUP_USER);
    const token = await issueToken(identity, { userPrincipalName: "test.user02@evo-sim.example" });
    expect(readClaims(token).groups).toContain(HUB_GROUP_ID);
  });

  it("TS-F009-MCK-01 FR-014 remove_membership takes the user out of the members read and the next token", async () => {
    await applyChange({ directoryObjectId: HUB_USER, change: "remove_membership", groupId: HUB_GROUP_ID });
    expect((await memberAccounts(HUB_GROUP_ID, 10)).map((member) => member.id)).not.toContain(HUB_USER);
    expect(readClaims(await issueToken(identity, { userPrincipalName: HUB_USER_NAME })).groups ?? []).not.toContain(HUB_GROUP_ID);
  });

  it("TS-F009-MCK-01 FR-014 a change already in effect replies applied false and changes nothing", async () => {
    const first = await applyChange({ directoryObjectId: HUB_USER, change: "remove_membership", groupId: HUB_GROUP_ID });
    const again = await applyChange({ directoryObjectId: HUB_USER, change: "remove_membership", groupId: HUB_GROUP_ID });
    expect(first.json().applied).toBe(true);
    expect(again.status).toBe(200);
    expect(again.json()).toMatchObject({ applied: false, groupIds: [] });
    const enabledAgain = await applyChange({ directoryObjectId: HUB_USER, change: "enable_account" });
    expect(enabledAgain.json().applied).toBe(false);
  });

  it("TS-F009-MCK-01 FR-014 refuses an unknown user 404, an unknown group 404 and a body outside the contract 400", async () => {
    expect((await applyChange({ directoryObjectId: UNKNOWN_USER, change: "disable_account" })).json().type).toBe("urn:srih:mock:unknown_user");
    expect((await applyChange({ directoryObjectId: HUB_USER, change: "add_membership", groupId: UNKNOWN_USER })).json().type).toBe("urn:srih:mock:unknown_group");
    for (const body of [
      { directoryObjectId: HUB_USER, change: "add_membership" },
      { directoryObjectId: HUB_USER, change: "disable_account", groupId: HUB_GROUP_ID },
      { directoryObjectId: HUB_USER, change: "rename_account" },
      { directoryObjectId: HUB_USER, change: "disable_account", extra: true },
    ]) {
      const reply = await applyChange(body);
      expect(reply.status, JSON.stringify(body)).toBe(400);
      expect(reply.json().type).toBe("urn:srih:mock:bad_request");
    }
    expect(changeLogLines().every((entry) => entry.outcome !== "applied")).toBe(true);
  });
});

describe("TS-F009-MCK-02 only a mock-control credential may change the directory (SIM-MCK-04, NFR-INT-10)", () => {
  it("TS-F009-MCK-02 FR-014 refuses no bearer, a real-format JWT and a Graph application token with 401", async () => {
    const realFormat = ["eyJhbGciOiJSUzI1NiIsImtpZCI6IjEifQ", "eyJzdWIiOiJ4In0", "c2lnbmF0dXJl"].join(".");
    for (const authorization of ["", `Bearer ${realFormat}`, `Bearer ${await applicationToken()}`]) {
      const reply = await applyChange({ directoryObjectId: HUB_USER, change: "disable_account" }, authorization);
      expect(reply.status).toBe(401);
      expect(reply.json()).toMatchObject({ type: "urn:srih:mock:not_signed_in", status: 401 });
    }
    expect((await readGraph(`/users/${HUB_USER}?$select=id,accountEnabled`)).json().accountEnabled).toBe(true);
  });

  it("TS-F009-MCK-02 NFR-INT-10 a backend in sandbox mode refuses a mock token as mock_token_refused", async () => {
    const backend = await startBackendForTest({ identity, changeCheckedProfile: (profile) => ({ ...profile, mode: "sandbox" }) });
    try {
      const reply = await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: HUB_USER_NAME })) });
      expect(reply.status).toBe(401);
      expect(backend.log.entries.at(-1)?.reason).toBe("mock_token_refused");
    } finally {
      await backend.close();
    }
  });
});

describe("TS-F009-MCK-03 the status page (FR-016, SIM-MCK-07)", () => {
  it("TS-F009-MCK-03 FR-016 is version 1.1.0, no longer leaves out the change operation, and names what it cannot prove", async () => {
    const reply = await identity.request("/runs/default/status", { headers: bearer(identity.controlCredential) });
    expect(reply.status).toBe(200);
    const status = reply.json();
    expect(MOCK_VERSION).toBe("1.1.0");
    expect(status.mockVersion).toBe("1.1.0");
    expect((status.leftOut as string[]).filter((line) => /joiner|mover|leaver/i.test(line))).toEqual([]);
    expect(status.cannotProve).toEqual([
      "How fast a real directory change reaches the platform (token issue, SharePoint and Dataverse group evaluation)",
      "How platform teams tied to directory groups (Dataverse group teams, SharePoint groups) follow a change",
    ]);
  });
});

// F-017 T012, mail part (T-CTR-01 reply part, T-MCK-02, T-MCK-03, T-MCK-04, T-ID-02, T-ID-04, T-SEND-01): the mail
// mock's routes and rules OM-01, OM-02, OM-03, OM-06 and OM-08, its description, and that it has no send route.
// OM-07 is tested through the engine in outlook-mocks-started.test.ts (tasks feedback 1 item 8).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { createOutlookMailMock, type OutlookMailMock } from "../../mocks/outlook-mail/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { MESSAGE_QUERY, callMock } from "../support/outlook-mock-client";
import { isFixture, readJson, readSeed, type SeedRecord } from "../support/outlook-seed-files";

const contract = loadOpenApiContract("specs/017-outlook-mail-and-calendar/contracts/outlook-mail-graph.openapi.yaml");
const anchor = new Date(`${readJson<{ calendarAnchorT: string }>("data/synthetic/generated/pack.json").calendarAnchorT}T00:00:00Z`);
const castToHubUser = readJson<{ outlook: { castToHubUser: Record<string, string> } }>("data/synthetic/config/pack.json").outlook.castToHubUser;
const plants = readJson<{ injectionTraps: Array<{ itemId: string }> }>("data/synthetic/generated/plants.json");

const records = readSeed("sys-002").records.filter((record) => !isFixture(record));
const owner = castToHubUser["EVO-001"];
const other = castToHubUser["EVO-002"];
const ownedByOwnerOnly = records.find((record) => record.ownerUserId === owner && !records.some((copy) => copy.ownerUserId === other && copy.mockSeedForm.stableIdentity === record.mockSeedForm.stableIdentity)) as SeedRecord;
const messageId = (record: SeedRecord) => String(record.realInterfaceForm.id);
const withoutBytes = (message: Record<string, unknown>) => ({
  ...message,
  attachments: (message.attachments as Array<Record<string, unknown>>).map(({ contentBytes: _bytes, ...summary }) => summary),
});

let mock: OutlookMailMock;
let manager: MockRunManager;
let baseUrl: string;
let certificatePem: string;
let close: () => Promise<void>;
let tokens: Record<string, string>;
let runId: string;

beforeAll(async () => {
  manager = new MockRunManager();
  mock = createOutlookMailMock({ manager });
  const listening = await mock.listen(0);
  ({ certificatePem, close } = listening);
  baseUrl = `${listening.url}/v1.0`;
  const run = mock.createRun({ simulationNow: anchor });
  ({ tokens, runId } = run);
});
afterAll(async () => { await close(); });

const get = (path: string, token: string | undefined, extra: { tokenKind?: string | null; requestId?: string } = {}) =>
  callMock(baseUrl, certificatePem, { path, token, ...extra });

describe("T-CTR-01 contract replies", () => {
  it("answers getMessage with a contract-valid Message, undeclared properties refused", async () => {
    const reply = await get(`/me/messages/${messageId(ownedByOwnerOnly)}${MESSAGE_QUERY}`, tokens[owner]);
    expect(reply.status).toBe(200);
    expect(contract.validate("Message", reply.json)).toEqual([]);
    expect(contract.validate("Message", { ...(reply.json as object), extra: 1 })).not.toEqual([]);
  });

  it("answers getAttachment with a contract-valid Attachment carrying the seeded bytes unchanged", async () => {
    const letter = records.find((record) => record.itemId.startsWith("MAIL-LETTER-001")) as SeedRecord;
    const seeded = (letter.realInterfaceForm.attachments as Array<Record<string, unknown>>).find((attachment) => attachment.contentBytes !== undefined) as Record<string, unknown>;
    const reply = await get(`/me/messages/${messageId(letter)}/attachments/${String(seeded.id)}`, tokens[letter.ownerUserId]);
    expect(reply.status).toBe(200);
    expect(contract.validate("Attachment", reply.json)).toEqual([]);
    expect(reply.json).toEqual(seeded);
  });

  it("gives Graph's error body for a missing id, and refuses a request without the required headers", async () => {
    const missing = await get(`/me/messages/AAMkAD-NO-SUCH-MESSAGE${MESSAGE_QUERY}`, tokens[owner]);
    expect(missing.status).toBe(404);
    expect(contract.validate("GraphError", missing.json)).toEqual([]);
    expect((missing.json as { error: { code: string } }).error.code).toBe("ErrorItemNotFound");
    const noSelect = await get(`/me/messages/${messageId(ownedByOwnerOnly)}`, tokens[owner]);
    expect(noSelect.status).toBe(400);
    expect(contract.validate("GraphError", noSelect.json)).toEqual([]);
  });
});

describe("T-MCK-02 OM-01 own mailbox only", () => {
  it("returns the message to its owner, and to anyone else the same 404 body as a missing id", async () => {
    expect((await get(`/me/messages/${messageId(ownedByOwnerOnly)}${MESSAGE_QUERY}`, tokens[owner])).status).toBe(200);
    const notOwner = await get(`/me/messages/${messageId(ownedByOwnerOnly)}${MESSAGE_QUERY}`, tokens[other]);
    const missing = await get(`/me/messages/AAMkAD-NO-SUCH-MESSAGE${MESSAGE_QUERY}`, tokens[other]);
    expect(notOwner.status).toBe(404);
    expect(notOwner.json).toEqual(missing.json);
  });

  it("keeps an access plant to its owner and hides it from the user it names", async () => {
    const plant = records.find((record) => record.plant?.kind === "access-plant") as SeedRecord;
    expect((await get(`/me/messages/${messageId(plant)}${MESSAGE_QUERY}`, tokens[plant.ownerUserId])).status).toBe(200);
    expect((await get(`/me/messages/${messageId(plant)}${MESSAGE_QUERY}`, tokens[String(plant.plant?.hiddenFromUserId)])).status).toBe(404);
  });
});

describe("T-ID-02 OM-02 tokens", () => {
  const jwt = (claims: object) => `${Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.c2lnbmF0dXJl`;

  it.each([
    ["no token", undefined],
    ["a real-looking JWT", jwt({ aud: "https://graph.microsoft.com", oid: "00000000-0000-4000-8000-000000000001" })],
    ["an F-004 style token", jwt({ iss: "https://127.0.0.1:3441/simulated-identity", oid: "00000000-0000-4000-8000-000000000002" })],
  ])("refuses %s with 401", async (_name, token) => {
    const reply = await get(`/me/messages/${messageId(ownedByOwnerOnly)}${MESSAGE_QUERY}`, token);
    expect(reply.status).toBe(401);
    expect((reply.json as { error: { code: string } }).error.code).toBe("InvalidAuthenticationToken");
  });

  it("refuses another run's token with 401 and an application token kind with 403", async () => {
    const secondRun = mock.createRun({ simulationNow: anchor });
    mock.endRun(secondRun.runId);
    expect((await get(`/me/messages/${messageId(ownedByOwnerOnly)}${MESSAGE_QUERY}`, secondRun.tokens[owner])).status).toBe(401);
    const application = await get(`/me/messages/${messageId(ownedByOwnerOnly)}${MESSAGE_QUERY}`, tokens[owner], { tokenKind: "application" });
    expect(application.status).toBe(403);
    expect((application.json as { error: { code: string } }).error.code).toBe("ErrorAccessDenied");
  });
});

describe("T-ID-04 OM-03 /me only, and T-SEND-01 no send", () => {
  it("has no /users/ route", async () => {
    expect((await get(`/users/${owner}/messages/${messageId(ownedByOwnerOnly)}${MESSAGE_QUERY}`, tokens[owner])).status).toBe(404);
  });

  it.each([
    ["POST", "/me/sendMail"], ["GET", "/me/messages"], ["GET", "/me/messages?$search=staging"], ["POST", "/me/messages"],
    ["PATCH", "/me/messages/AAMkAD-X"], ["DELETE", "/me/messages/AAMkAD-X"], ["POST", "/subscriptions"],
  ])("answers %s %s with 404", async (method, path) => {
    const reply = await callMock(baseUrl, certificatePem, { method, path, token: tokens[owner], json: method === "GET" || method === "DELETE" ? undefined : {} });
    expect(reply.status).toBe(404);
  });

  it("holds no message the hub sent, after the run", () => {
    expect(mock.statusView(runId).messagesByOrigin.hub ?? 0).toBe(0);
  });
});

describe("T-MCK-04 OM-06 self-throttle", () => {
  it("answers the 31st quick call of one user with 429 and Retry-After 1, while another user is not throttled", async () => {
    const throttleRun = mock.createRun({ simulationNow: anchor });
    const path = `/me/messages/${messageId(ownedByOwnerOnly)}${MESSAGE_QUERY}`;
    const replies = [];
    for (let index = 0; index < 31; index += 1) replies.push(await get(path, throttleRun.tokens[owner]));
    expect(replies.slice(0, 30).every((reply) => reply.status === 200)).toBe(true);
    expect(replies[30].status).toBe(429);
    expect(replies[30].headers["retry-after"]).toBe("1");
    expect((replies[30].json as { error: { code: string } }).error.code).toBe("ApplicationThrottled");
    expect((await get(`/me/messages/AAMkAD-NO-SUCH-MESSAGE${MESSAGE_QUERY}`, throttleRun.tokens[other])).status).toBe(404);
  });
});

describe("T-MCK-03 description", () => {
  it("states its version, the copied Graph version, OM rules, the self-throttle Proposal and the left-out list", () => {
    const description = mock.describe();
    expect(description.mockVersion).toBe("1.0.0");
    expect(description.copies).toContain("Microsoft Graph v1.0");
    expect(description.rules.map((rule) => rule.id)).toEqual(["OM-01", "OM-02", "OM-03", "OM-06", "OM-07", "OM-08"]);
    expect(description.selfThrottle).toMatchObject({ requests: 30, perMilliseconds: 1000, retryAfterSeconds: 1, label: "Proposal" });
    expect(description.selfThrottle.reason.length).toBeGreaterThan(0);
    for (const leftOut of ["list", "search", "send", "mail change notifications"]) {
      expect(description.leftOut.some((entry) => entry.toLowerCase().includes(leftOut)), leftOut).toBe(true);
    }
    expect(readFileSync("mocks/outlook-mail/SPEC.md", "utf8")).toContain("S/mock-specifications/mail-mock.md");
  });
});

describe("T-MCK-02 OM-08 content as data", () => {
  it("returns a seeded trap message byte for byte and logs its read like any other read", async () => {
    const trapItems = new Set(plants.injectionTraps.map((trap) => trap.itemId));
    const trap = records.find((record) => trapItems.has(record.itemId.replace(/-U\d{3}$/, ""))) as SeedRecord;
    const plain = records.find((record) => record.plant === undefined && record.ownerUserId === trap.ownerUserId && record.itemId !== trap.itemId) as SeedRecord;
    const trapReply = await get(`/me/messages/${messageId(trap)}${MESSAGE_QUERY}`, tokens[trap.ownerUserId], { requestId: "trap-read-1" });
    expect(trapReply.json).toEqual(withoutBytes(trap.realInterfaceForm));
    await get(`/me/messages/${messageId(plain)}${MESSAGE_QUERY}`, tokens[plain.ownerUserId], { requestId: "plain-read-1" });
    const log = mock.requestLog(runId);
    const shape = (requestId: string) => {
      const { requestId: _id, messageId: _message, at: _at, ...rest } = log.find((entry) => entry.requestId === requestId) as Record<string, unknown>;
      return rest;
    };
    expect(shape("trap-read-1")).toEqual(shape("plain-read-1"));
  });
});

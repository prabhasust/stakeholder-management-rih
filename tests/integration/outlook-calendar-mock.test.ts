// F-017 T012, calendar part (T-CTR-02 reply part, T-MCK-02, T-MCK-03, T-MCK-04, T-ID-02, T-ID-04, T-SUB-01 mock
// part, T-SUB-05): the calendar mock's routes and rules OM-01 to OM-06 and OM-08, with a grant and a refusal for each.
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { createOutlookCalendarMock, type OutlookCalendarMock } from "../../mocks/outlook-calendar/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { EVENT_SELECT, callMock } from "../support/outlook-mock-client";
import { isFixture, readJson, readSeed, type SeedRecord } from "../support/outlook-seed-files";

const contract = loadOpenApiContract("specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml");
const anchor = new Date(`${readJson<{ calendarAnchorT: string }>("data/synthetic/generated/pack.json").calendarAnchorT}T00:00:00Z`);
const castToHubUser = readJson<{ outlook: { castToHubUser: Record<string, string> } }>("data/synthetic/config/pack.json").outlook.castToHubUser;
const records = readSeed("sys-021").records.filter((record) => !isFixture(record));
const owner = castToHubUser["EVO-001"];
const other = castToHubUser["EVO-002"];
const eventId = (record: SeedRecord) => String(record.realInterfaceForm.id);
const ownersOnly = (record: SeedRecord) => record.ownerUserId === owner && !records.some((copy) => copy.ownerUserId === other && copy.itemId.replace(/-U\d{3}$/, "") === record.itemId.replace(/-U\d{3}$/, ""));
const marked = (marking: string) => records.find((record) => record.mockSeedForm.privacyMarking === marking && record.ownerUserId === owner) as SeedRecord;
const CLIENT_STATE = "c".repeat(48);
// A wide window, so every seeded event of the owner is in it.
const WINDOW = `startDateTime=${new Date(anchor.getTime() - 800 * 86_400_000).toISOString()}&endDateTime=${new Date(anchor.getTime() + 60 * 86_400_000).toISOString()}`;

/** A receiving address on loopback: echoes the validation token (or not), and keeps every notification body. */
interface Receiver { url: string; bodies: unknown[]; echo: "yes" | "no"; server: Server }
async function startReceiver(): Promise<Receiver> {
  const files = createLocalCertificate();
  const receiver = { bodies: [] as unknown[], echo: "yes" as "yes" | "no" } as Receiver;
  receiver.server = createServer({ key: readFileSync(files.keyPath), cert: readFileSync(files.certificatePath), minVersion: "TLSv1.2" }, (request, response) => {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const token = url.searchParams.get("validationToken");
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      if (token !== null) {
        if (receiver.echo === "no") { response.writeHead(500); response.end(); return; }
        response.writeHead(200, { "Content-Type": "text/plain" });
        response.end(token);
        return;
      }
      receiver.bodies.push(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      response.writeHead(202);
      response.end();
    });
  });
  await new Promise<void>((resolve) => receiver.server.listen(0, "127.0.0.1", resolve));
  receiver.url = `https://127.0.0.1:${(receiver.server.address() as AddressInfo).port}/notifications`;
  return receiver;
}

let now = anchor.getTime();
const manager = new MockRunManager(100, { time: { now: () => new Date(now) } });
let mock: OutlookCalendarMock;
let baseUrl: string;
let certificatePem: string;
let close: () => Promise<void>;
let tokens: Record<string, string>;
let runId: string;
let receiver: Receiver;

beforeAll(async () => {
  mock = createOutlookCalendarMock({ manager });
  const listening = await mock.listen(0);
  ({ certificatePem, close } = listening);
  baseUrl = `${listening.url}/v1.0`;
  ({ tokens, runId } = mock.createRun({ simulationNow: anchor }));
  receiver = await startReceiver();
});
afterAll(async () => {
  await close();
  await new Promise<void>((resolve) => receiver.server.close(() => resolve()));
});

const get = (path: string, token: string | undefined, tokenKind?: string) => callMock(baseUrl, certificatePem, { path, token, tokenKind });
const subscribe = (token: string, notificationUrl: string, minutes = 60) => callMock(baseUrl, certificatePem, {
  method: "POST", path: "/subscriptions", token,
  json: { changeType: "created,updated,deleted", notificationUrl, resource: "me/events", expirationDateTime: new Date(now + minutes * 60_000).toISOString(), clientState: CLIENT_STATE },
});

describe("T-CTR-02 contract replies", () => {
  it("answers getEvent, listCalendarView and calendarViewDelta with contract-valid bodies, paged by @odata.nextLink", async () => {
    const event = await get(`/me/events/${eventId(marked("none") ?? records[0])}?$select=${EVENT_SELECT}`, tokens[owner]);
    expect(contract.validate("Event", event.json)).toEqual([]);
    const page = await callMock(baseUrl, certificatePem, { path: `/me/calendarView?${WINDOW}&$select=${EVENT_SELECT}`, token: tokens[owner], headers: { Prefer: "odata.maxpagesize=2" } });
    expect(page.status).toBe(200);
    expect(contract.validate("EventPage", page.json)).toEqual([]);
    const nextLink = (page.json as { "@odata.nextLink"?: string })["@odata.nextLink"];
    expect(nextLink).toMatch(/\$skiptoken=/);
    const next = await callMock(baseUrl, certificatePem, { path: String(nextLink).replace(baseUrl, ""), token: tokens[owner] });
    expect(contract.validate("EventPage", next.json)).toEqual([]);
    const delta = await get(`/me/calendarView/delta?${WINDOW}`, tokens[owner]);
    expect(contract.validate("DeltaPage", delta.json)).toEqual([]);
    expect((delta.json as { "@odata.deltaLink"?: string })["@odata.deltaLink"]).toMatch(/\$deltatoken=/);
    const missing = await get(`/me/events/AAMkAD-NO-SUCH-EVENT?$select=${EVENT_SELECT}`, tokens[owner]);
    expect(missing.status).toBe(404);
    expect(contract.validate("GraphError", missing.json)).toEqual([]);
  });
});

describe("T-MCK-02 OM-01 and OM-04", () => {
  it("returns an event to its owner and gives anyone else the 404 of a missing id", async () => {
    const record = records.find(ownersOnly) as SeedRecord;
    expect((await get(`/me/events/${eventId(record)}?$select=${EVENT_SELECT}`, tokens[owner])).status).toBe(200);
    const notOwner = await get(`/me/events/${eventId(record)}?$select=${EVENT_SELECT}`, tokens[other]);
    const missing = await get(`/me/events/AAMkAD-NO-SUCH-EVENT?$select=${EVENT_SELECT}`, tokens[other]);
    expect(notOwner.status).toBe(404);
    expect(notOwner.json).toEqual(missing.json);
  });

  it.each(["private", "confidential", "personal"])("returns a %s event to its owner with sensitivity as seeded, and hides it from another user", async (marking) => {
    const record = marked(marking);
    const own = await get(`/me/events/${eventId(record)}?$select=${EVENT_SELECT}`, tokens[owner]);
    expect((own.json as { sensitivity: string }).sensitivity).toBe(marking);
    const listed = await get(`/me/calendarView?${WINDOW}&$select=${EVENT_SELECT}`, tokens[owner]);
    expect((listed.json as { value: Array<{ id: string }> }).value.some((event) => event.id === eventId(record))).toBe(true);
    const byOther = await get(`/me/events/${eventId(record)}?$select=${EVENT_SELECT}`, tokens[other]);
    const missing = await get(`/me/events/AAMkAD-NO-SUCH-EVENT?$select=${EVENT_SELECT}`, tokens[other]);
    expect(byOther.status).toBe(404);
    expect(byOther.json).toEqual(missing.json);
    const otherList = await get(`/me/calendarView?${WINDOW}&$select=${EVENT_SELECT}`, tokens[other]);
    expect((otherList.json as { value: Array<{ id: string }> }).value.some((event) => event.id === eventId(record))).toBe(false);
  });
});

describe("T-ID-02 OM-02 and T-ID-04 OM-03", () => {
  it("refuses an unknown token with 401 and an application token kind with 403", async () => {
    expect((await get(`/me/calendarView?${WINDOW}&$select=${EVENT_SELECT}`, "not-a-mock-token")).status).toBe(401);
    expect((await get(`/me/calendarView?${WINDOW}&$select=${EVENT_SELECT}`, tokens[owner], "application")).status).toBe(403);
  });

  // Mid-build decision 3: the same token cases as the mail mock's T-ID-02.
  const jwt = (claims: object) => `${Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.c2lnbmF0dXJl`;
  it.each([
    ["no token", undefined],
    ["a real-looking JWT", jwt({ aud: "https://graph.microsoft.com", oid: "00000000-0000-4000-8000-000000000001" })],
    ["an F-004 style token", jwt({ iss: "https://127.0.0.1:3441/simulated-identity", oid: "00000000-0000-4000-8000-000000000002" })],
  ])("refuses %s with 401 InvalidAuthenticationToken", async (_name, token) => {
    const reply = await get(`/me/calendarView?${WINDOW}&$select=${EVENT_SELECT}`, token);
    expect(reply.status).toBe(401);
    expect((reply.json as { error: { code: string } }).error.code).toBe("InvalidAuthenticationToken");
  });

  it("refuses another run's token with 401, and an application kind with 403 ErrorAccessDenied", async () => {
    const secondRun = mock.createRun({ simulationNow: anchor });
    mock.endRun(secondRun.runId);
    expect((await get(`/me/calendarView?${WINDOW}&$select=${EVENT_SELECT}`, secondRun.tokens[owner])).status).toBe(401);
    const application = await get(`/me/calendarView?${WINDOW}&$select=${EVENT_SELECT}`, tokens[owner], "application");
    expect((application.json as { error: { code: string } }).error.code).toBe("ErrorAccessDenied");
  });

  it("has no /users/ route and no write route on events", async () => {
    expect((await get(`/users/${owner}/calendarView?${WINDOW}`, tokens[owner])).status).toBe(404);
    for (const method of ["POST", "PATCH", "DELETE"]) {
      const reply = await callMock(baseUrl, certificatePem, { method, path: `/me/events${method === "POST" ? "" : `/${eventId(records[0])}`}`, token: tokens[owner], json: method === "DELETE" ? undefined : {} });
      expect(reply.status, method).toBe(404);
    }
  });
});

describe("T-SUB-01 OM-05 subscriptions (mock part)", () => {
  it("makes a subscription only after the receiver echoes the validation token, capped at 4,230 minutes", async () => {
    receiver.echo = "yes";
    const made = await subscribe(tokens[owner], receiver.url, 10_000);
    expect(made.status).toBe(201);
    expect(contract.validate("Subscription", made.json)).toEqual([]);
    const expires = Date.parse((made.json as { expirationDateTime: string }).expirationDateTime);
    expect(expires).toBe(now + 4230 * 60_000);
    expect(mock.statusView(runId).activeSubscriptions).toBeGreaterThanOrEqual(1);
  });

  it("makes none when the receiver does not echo, and refuses a non-loopback address with 403", async () => {
    const before = mock.statusView(runId).activeSubscriptions;
    receiver.echo = "no";
    const refused = await subscribe(tokens[owner], receiver.url);
    expect(refused.status).toBe(400);
    expect((refused.json as { error: { code: string } }).error.code).toBe("ValidationError");
    receiver.echo = "yes";
    const outside = await subscribe(tokens[owner], "https://receiver.gov-sim.example/notifications");
    expect(outside.status).toBe(403);
    // Mid-build decision 3: loopback over plain http is refused too, as an invalid request, because the contract's
    // SubscriptionRequest pattern `^https://` is checked before the address rule. https on `localhost` is loopback.
    expect((await subscribe(tokens[owner], receiver.url.replace("https://", "http://"))).status).toBe(400);
    expect(mock.statusView(runId).activeSubscriptions).toBe(before);
    const onLocalhost = await subscribe(tokens[owner], receiver.url.replace("127.0.0.1", "localhost"));
    expect(onLocalhost.status).toBe(201);
    await callMock(baseUrl, certificatePem, { method: "DELETE", path: `/subscriptions/${(onLocalhost.json as { id: string }).id}`, token: tokens[owner] });
  });

  it("sends each change only the declared fields, and nothing after removal or expiry", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    receiver.echo = "yes";
    const made = (await subscribe(run.tokens[owner], receiver.url, 30)).json as { id: string };
    const target = records.filter(ownersOnly)[0];
    receiver.bodies.length = 0;
    await mock.removeEvent(run.runId, owner, eventId(target));
    expect(receiver.bodies).toHaveLength(1);
    const body = receiver.bodies[0] as { value: Array<Record<string, unknown>> };
    expect(contract.validate("NotificationCollection", body)).toEqual([]);
    expect(body.value[0]).toMatchObject({ subscriptionId: made.id, clientState: CLIENT_STATE, changeType: "deleted", resourceData: { id: eventId(target) } });
    for (const field of ["subject", "body", "attendees", "location", "start", "end"]) expect(JSON.stringify(body)).not.toContain(`"${field}"`);

    // Removed by another user: 404; by its maker: 204, and nothing is sent afterwards.
    expect((await callMock(baseUrl, certificatePem, { method: "DELETE", path: `/subscriptions/${made.id}`, token: run.tokens[other] })).status).toBe(404);
    expect((await callMock(baseUrl, certificatePem, { method: "DELETE", path: `/subscriptions/${made.id}`, token: run.tokens[owner] })).status).toBe(204);
    receiver.bodies.length = 0;
    await mock.removeEvent(run.runId, owner, eventId(records.filter(ownersOnly)[1]));
    expect(receiver.bodies).toHaveLength(0);

    // Mid-build decision 3, the rest of OM-05.
    // A lifetime under the cap is kept as asked, and the entry carries every declared field.
    const second = (await subscribe(run.tokens[owner], receiver.url, 30)).json as { id: string; expirationDateTime: string };
    expect(Date.parse(second.expirationDateTime)).toBe(now + 30 * 60_000);
    const third = (await subscribe(run.tokens[owner], receiver.url, 30)).json as { id: string };
    // Renewal by a user other than the maker is a 404.
    const renewByOther = await callMock(baseUrl, certificatePem, {
      method: "PATCH", path: `/subscriptions/${second.id}`, token: run.tokens[other], json: { expirationDateTime: new Date(now + 60 * 60_000).toISOString() },
    });
    expect(renewByOther.status).toBe(404);
    // One change reaching two subscriptions with the same address is one body with one entry each.
    receiver.bodies.length = 0;
    await mock.removeEvent(run.runId, owner, eventId(records.filter(ownersOnly)[3]));
    expect(receiver.bodies).toHaveLength(1);
    const batched = receiver.bodies[0] as { value: Array<Record<string, unknown>> };
    expect(batched.value.map((entry) => entry.subscriptionId).sort()).toEqual([second.id, third.id].sort());
    for (const entry of batched.value) {
      expect(Object.keys(entry).sort()).toEqual(["changeType", "clientState", "resource", "resourceData", "subscriptionExpirationDateTime", "subscriptionId"]);
    }
    for (const id of [second.id, third.id]) await callMock(baseUrl, certificatePem, { method: "DELETE", path: `/subscriptions/${id}`, token: run.tokens[owner] });
    receiver.bodies.length = 0;

    // Expiry on the run's clock: a 30-minute subscription sends nothing an hour later.
    await subscribe(run.tokens[owner], receiver.url, 30);
    now += 60 * 60_000;
    await mock.removeEvent(run.runId, owner, eventId(records.filter(ownersOnly)[2]));
    expect(receiver.bodies).toHaveLength(0);
  });
});

describe("T-MCK-04 OM-06 self-throttle", () => {
  it("answers the 31st quick call of one user with 429 and Retry-After 1, while another user is not throttled", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const path = `/me/events/AAMkAD-NO-SUCH-EVENT?$select=${EVENT_SELECT}`;
    const statuses: number[] = [];
    let last;
    for (let index = 0; index < 31; index += 1) {
      last = await get(path, run.tokens[owner]);
      statuses.push(last.status);
    }
    expect(statuses.slice(0, 30).every((status) => status === 404)).toBe(true);
    expect(statuses[30]).toBe(429);
    expect(last?.headers["retry-after"]).toBe("1");
    expect((await get(path, run.tokens[other])).status).toBe(404);
  });
});

describe("T-MCK-03 description", () => {
  it("states its version, the copied Graph version, OM-01 to OM-08, the self-throttle Proposal and the left-out list", () => {
    const description = mock.describe();
    expect(description.mockVersion).toBe("1.0.0");
    expect(description.copies).toContain("Microsoft Graph v1.0");
    expect(description.rules.map((rule) => rule.id)).toEqual(["OM-01", "OM-02", "OM-03", "OM-04", "OM-05", "OM-06", "OM-07", "OM-08"]);
    expect(description.selfThrottle).toMatchObject({ requests: 30, perMilliseconds: 1000, retryAfterSeconds: 1, label: "Proposal" });
    expect(description.leftOut.length).toBeGreaterThan(0);
    expect(readFileSync("mocks/outlook-calendar/SPEC.md", "utf8")).toContain("S/mock-specifications/calendar-mock.md");
  });
});

describe("T-SUB-05 OM-08 content as data", () => {
  it("returns an event exactly as seeded", async () => {
    const record = records.find(ownersOnly) as SeedRecord;
    const reply = await get(`/me/events/${eventId(record)}?$select=${EVENT_SELECT}`, tokens[owner]);
    expect(reply.json).toEqual(record.realInterfaceForm);
  });
});

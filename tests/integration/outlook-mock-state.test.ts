// F-017 T013 (T-MCK-05, T-MCK-06, the mock half of T-FLT-01 to T-FLT-05; SIM-MCK-06, SIM-MCK-07, SIM-MCK-15): a reset
// returns each mock to its seed with no subscription left, the status views hold counts only, and each fault mode
// gives its reply on the routes the connectors use.
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { createOutlookCalendarMock, type OutlookCalendarMock } from "../../mocks/outlook-calendar/server";
import { createOutlookMailMock, type OutlookMailMock } from "../../mocks/outlook-mail/server";
import type { EngineEvent } from "../../mocks/shared/engine-event";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { EVENT_SELECT, MESSAGE_QUERY, callMock } from "../support/outlook-mock-client";
import { isFixture, readJson, readSeed, type SeedRecord } from "../support/outlook-seed-files";

const FEATURE = "specs/017-outlook-mail-and-calendar/contracts";
const mailContract = loadOpenApiContract(`${FEATURE}/outlook-mail-graph.openapi.yaml`);
const calendarContract = loadOpenApiContract(`${FEATURE}/outlook-calendar-graph.openapi.yaml`);
const anchor = new Date(`${readJson<{ calendarAnchorT: string }>("data/synthetic/generated/pack.json").calendarAnchorT}T00:00:00Z`);
const castToHubUser = readJson<{ outlook: { castToHubUser: Record<string, string> } }>("data/synthetic/config/pack.json").outlook.castToHubUser;
const owner = castToHubUser["EVO-001"];
const mailRecords = readSeed("sys-002").records.filter((record) => !isFixture(record));
const calendarRecords = readSeed("sys-021").records.filter((record) => !isFixture(record));
const ownMessage = mailRecords.find((record) => record.ownerUserId === owner) as SeedRecord;
const ownEvent = calendarRecords.find((record) => record.ownerUserId === owner) as SeedRecord;
const WINDOW = `startDateTime=${new Date(anchor.getTime() - 800 * 86_400_000).toISOString()}&endDateTime=${new Date(anchor.getTime() + 60 * 86_400_000).toISOString()}`;

const manager = new MockRunManager();
let mail: OutlookMailMock;
let calendar: OutlookCalendarMock;
const urls: Record<string, string> = {};
let certificatePem = "";
const closers: Array<() => Promise<void>> = [];
let receiverUrl = "";

beforeAll(async () => {
  mail = createOutlookMailMock({ manager, slowDelayMilliseconds: 50, retryAfterSeconds: 2 });
  calendar = createOutlookCalendarMock({ manager, slowDelayMilliseconds: 50, retryAfterSeconds: 2 });
  for (const [name, mock] of [["mail", mail], ["calendar", calendar]] as const) {
    const started = await mock.listen(0);
    urls[name] = `${started.url}/v1.0`;
    certificatePem = started.certificatePem;
    closers.push(started.close);
  }
  const files = createLocalCertificate();
  const receiver = createServer({ key: readFileSync(files.keyPath), cert: readFileSync(files.certificatePath) }, (request, response) => {
    const token = new URL(request.url ?? "/", "https://127.0.0.1").searchParams.get("validationToken");
    request.resume();
    request.on("end", () => { response.writeHead(token ? 200 : 202, { "Content-Type": "text/plain" }); response.end(token ?? ""); });
  });
  await new Promise<void>((resolve) => receiver.listen(0, "127.0.0.1", resolve));
  receiverUrl = `https://127.0.0.1:${(receiver.address() as AddressInfo).port}/notifications`;
  closers.push(() => new Promise<void>((resolve) => receiver.close(() => resolve())));
});
afterAll(async () => { for (const close of closers) await close(); });

function engineEvent(eventType: "mail.send" | "calendar.invite", action: string, items: EngineEvent["items"], people: EngineEvent["people"]): EngineEvent {
  return { requestIdentifier: `state-${action}`, scenarioRunId: "run-state", stepIndex: 0, eventType, action, simulatedTime: anchor.toISOString(), people, items };
}

describe("T-MCK-05 reset", () => {
  it("returns the mail mock to its seed after a message arrives", async () => {
    const run = mail.createRun({ simulationNow: anchor });
    const before = mail.seedSummary(run.runId);
    const handler = manager.intakeRegistry.find(run.runId, "SYS-002", "mail.send");
    expect(handler).toBeDefined();
    const reply = await handler?.(engineEvent("mail.send", "send", [{ itemId: "STATE-MAIL-1", dataClass: "general", scope: "network", sensitivity: "general", simulatedMarking: true, content: { subject: "State check", body: "SIMULATED DATA" } }], [
      { role: "from", personId: "GOV-001", address: "gov-001@gov-sim.example" }, { role: "to", personId: "EVO-001", address: "evo-001@evo-sim.example" },
    ]), { runId: run.runId, systemId: "SYS-002" });
    expect(reply).toEqual({ outcome: "accepted" });
    expect(mail.seedSummary(run.runId)?.messageCount).toBe((before?.messageCount ?? 0) + 1);
    expect(mail.resetRun(run.runId)).toBe(true);
    expect(mail.seedSummary(run.runId)).toEqual(before);
  });

  it("returns the calendar mock to its seed with no subscription left", async () => {
    const run = calendar.createRun({ simulationNow: anchor });
    const before = calendar.seedSummary(run.runId);
    const made = await callMock(urls.calendar, certificatePem, {
      method: "POST", path: "/subscriptions", token: run.tokens[owner],
      json: { changeType: "created,updated,deleted", notificationUrl: receiverUrl, resource: "me/events", expirationDateTime: new Date(anchor.getTime() + 3_600_000).toISOString(), clientState: "s".repeat(44) },
    });
    expect(made.status).toBe(201);
    await calendar.removeEvent(run.runId, owner, String(ownEvent.realInterfaceForm.id));
    expect(calendar.statusView(run.runId).activeSubscriptions).toBe(1);
    expect(calendar.resetRun(run.runId)).toBe(true);
    expect(calendar.statusView(run.runId).activeSubscriptions).toBe(0);
    expect(calendar.seedSummary(run.runId)).toEqual(before);
    expect(calendar.calendar(run.runId, owner).some((event) => event.id === ownEvent.realInterfaceForm.id)).toBe(true);
  });
});

describe("T-MCK-06 status views", () => {
  it("show counts only, never a subject, body or address", async () => {
    const mailRun = mail.createRun({ simulationNow: anchor });
    const calendarRun = calendar.createRun({ simulationNow: anchor });
    await callMock(urls.mail, certificatePem, { path: `/me/messages/${String(ownMessage.realInterfaceForm.id)}${MESSAGE_QUERY}`, token: mailRun.tokens[owner] });
    await callMock(urls.calendar, certificatePem, { path: `/me/events/${String(ownEvent.realInterfaceForm.id)}?$select=${EVENT_SELECT}`, token: calendarRun.tokens[owner] });
    const text = JSON.stringify([mail.statusView(mailRun.runId), calendar.statusView(calendarRun.runId)]);
    for (const record of [...mailRecords.slice(0, 20), ...calendarRecords.slice(0, 20)]) {
      expect(text).not.toContain(String(record.mockSeedForm.subject));
      expect(text).not.toContain(String(record.mockSeedForm.body));
    }
    expect(text).not.toMatch(/@(evo|gov)-sim\.example/);
    expect(mail.statusView(mailRun.runId).requestCounts["getMessage:200"]).toBe(1);
    expect(calendar.statusView(calendarRun.runId).requestCounts["getEvent:200"]).toBe(1);
  });
});

describe("T-FLT-01 to T-FLT-05 (mock half) fault modes", () => {
  const modes: FaultMode[] = ["down", "slow", "throttled", "bad_data", "duplicate"];

  it.each(modes)("mail mock in %s mode", async (mode) => {
    const run = mail.createRun({ simulationNow: anchor });
    manager.setFault(run.runId, mode);
    const reply = await callMock(urls.mail, certificatePem, { path: `/me/messages/${String(ownMessage.realInterfaceForm.id)}${MESSAGE_QUERY}`, token: run.tokens[owner] });
    if (mode === "down") {
      expect(reply.status).toBe(503);
      expect(mailContract.validate("GraphError", reply.json)).toEqual([]);
    } else if (mode === "throttled") {
      expect(reply.status).toBe(429);
      expect(reply.headers["retry-after"]).toBe("2");
      expect(mailContract.validate("GraphError", reply.json)).toEqual([]);
    } else if (mode === "bad_data") {
      expect(reply.status).toBe(200);
      expect(reply.json === undefined || mailContract.validate("Message", reply.json).length > 0).toBe(true);
    } else if (mode === "duplicate") {
      const message = reply.json as { id: string; internetMessageId: string };
      expect(message.id).not.toBe(ownMessage.realInterfaceForm.id);
      expect(message.internetMessageId).toBe(ownMessage.realInterfaceForm.internetMessageId);
    } else {
      expect(reply.status).toBe(200);
      expect(mailContract.validate("Message", reply.json)).toEqual([]);
    }
  });

  it.each(modes)("calendar mock in %s mode", async (mode) => {
    const run = calendar.createRun({ simulationNow: anchor });
    manager.setFault(run.runId, mode);
    const reply = await callMock(urls.calendar, certificatePem, { path: `/me/calendarView?${WINDOW}&$select=${EVENT_SELECT}`, token: run.tokens[owner] });
    if (mode === "down" || mode === "throttled") {
      expect(reply.status).toBe(mode === "down" ? 503 : 429);
      expect(calendarContract.validate("GraphError", reply.json)).toEqual([]);
      return;
    }
    expect(reply.status).toBe(200);
    const ids = (reply.json as { value: Array<{ id?: string }> }).value.map((event) => event.id);
    if (mode === "bad_data") expect(calendarContract.validate("EventPage", reply.json).length).toBeGreaterThan(0);
    else if (mode === "duplicate") expect(new Set(ids).size).toBeLessThan(ids.length);
    else expect(calendarContract.validate("EventPage", reply.json)).toEqual([]);
  });
});

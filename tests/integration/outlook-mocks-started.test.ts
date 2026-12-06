// F-017 T014 (T-MCK-01, T-MCK-07, T-MODE-02 start part; FR-025, FR-026, FR-028, US4-s1, US4-s6, SIM-MCK-14): both
// Outlook mocks start with every other part through the one start, take in the scenario engine's mail and meetings,
// and refuse (never drop) what is above their class cap (OM-07).
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { outcomeOfReply } from "../../mocks/scenario-engine/event-player";
import type { EngineEvent } from "../../mocks/shared/engine-event";
import { handleEngineEvent } from "../../mocks/shared/engine-intake-registry";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { startSystem, SystemStartFailed, type StartedSystem } from "../helpers/started-system";
import { callMock } from "../support/outlook-mock-client";
import { readJson } from "../support/outlook-seed-files";

const castToHubUser = readJson<{ outlook: { castToHubUser: Record<string, string> } }>("data/synthetic/config/pack.json").outlook.castToHubUser;
const engager1 = castToHubUser["EVO-001"];
const engager3 = castToHubUser["EVO-003"];
const FIVE_MINUTES_SECONDS = 300;

let running: StartedSystem;
const notified: unknown[] = [];
let receiverUrl = "";
let closeReceiver: () => Promise<void>;

beforeAll(async () => {
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f017-start-")) });
  const files = createLocalCertificate();
  const receiver = createServer({ key: readFileSync(files.keyPath), cert: readFileSync(files.certificatePath) }, (request, response) => {
    const token = new URL(request.url ?? "/", "https://127.0.0.1").searchParams.get("validationToken");
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      if (!token) notified.push(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      response.writeHead(token ? 200 : 202, { "Content-Type": "text/plain" });
      response.end(token ?? "");
    });
  });
  await new Promise<void>((resolve) => receiver.listen(0, "127.0.0.1", resolve));
  receiverUrl = `https://127.0.0.1:${(receiver.address() as AddressInfo).port}/notifications`;
  closeReceiver = () => new Promise<void>((resolve) => receiver.close(() => resolve()));
}, 320_000);
afterAll(async () => { await running?.stop(); await closeReceiver?.(); });

function event(eventType: EngineEvent["eventType"], action: string, item: Partial<EngineEvent["items"][number]> & { itemId: string }, people: EngineEvent["people"], extra: Partial<EngineEvent> = {}): EngineEvent {
  return {
    requestIdentifier: `f017-${eventType}-${action}-${item.itemId}`, scenarioRunId: "f017-started", stepIndex: 0, eventType, action,
    simulatedTime: new Date().toISOString(), people,
    items: [{ dataClass: "general", scope: "network", sensitivity: "general", simulatedMarking: true, content: { subject: "Engine item", body: "SIMULATED DATA" }, ...item }],
    ...extra,
  };
}
const person = (role: EngineEvent["people"][number]["role"], personId: string) => ({ role, personId, address: `${personId.toLowerCase()}@${personId.startsWith("EVO") ? "evo" : "gov"}-sim.example` });

async function play(systemId: "SYS-002" | "SYS-021", runId: string, played: EngineEvent) {
  const reply = await handleEngineEvent(running.simulation.environment.manager.intakeRegistry, { runId, systemId, event: played });
  return outcomeOfReply({ status: reply.status, body: reply.body });
}

describe("T-MCK-01 both mocks start with every other part", () => {
  it("starts outlook-mail and outlook-calendar, ready within 300 s, with no generic mock-SYS-002 or mock-SYS-021 part", () => {
    expect(running.partNames).toContain("outlook-mail");
    expect(running.partNames).toContain("outlook-calendar");
    expect(running.partNames).not.toContain("mock-SYS-002");
    expect(running.partNames).not.toContain("mock-SYS-021");
    expect(running.readySeconds).toBeLessThanOrEqual(FIVE_MINUTES_SECONDS);
    expect(running.addresses["outlook-mail"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
    expect(running.addresses["outlook-calendar"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
  });

  it("holds the seeded mailboxes and calendars", () => {
    const { mail, calendar } = running.outlook;
    expect(mail.mock.seedSummary(mail.runId)?.messageCount).toBeGreaterThan(0);
    expect(calendar.mock.seedSummary(calendar.runId)?.eventCount).toBeGreaterThan(0);
    expect(mail.mock.mailbox(mail.runId, engager1).length).toBeGreaterThan(0);
    expect(calendar.mock.calendar(calendar.runId, engager1).length).toBeGreaterThan(0);
  });
});

describe("T-MODE-02 (start part)", () => {
  it("refuses the start with CON03_MODE=live and starts nothing", async () => {
    const before = process.env.CON03_MODE;
    process.env.CON03_MODE = "live";
    const lines: string[] = [];
    try {
      await expect(startSystem({ write: (line) => lines.push(line) })).rejects.toBeInstanceOf(SystemStartFailed);
      expect(lines.some((line) => / result=ready$/.test(line))).toBe(false);
    } finally {
      if (before === undefined) delete process.env.CON03_MODE;
      else process.env.CON03_MODE = before;
    }
  });
});

describe("T-MCK-07 engine intake", () => {
  it("puts a played mail.send (send, reply) in each addressed engager's mailbox", async () => {
    const { mail } = running.outlook;
    const before1 = mail.mock.mailbox(mail.runId, engager1).length;
    const before3 = mail.mock.mailbox(mail.runId, engager3).length;
    expect(await play("SYS-002", mail.runId, event("mail.send", "send", { itemId: "ENGINE-MAIL-001" }, [person("from", "GOV-002"), person("to", "EVO-001"), person("to", "EVO-003")]))).toEqual({ outcome: "played" });
    expect(await play("SYS-002", mail.runId, event("mail.send", "reply", { itemId: "ENGINE-MAIL-002" }, [person("from", "GOV-002"), person("to", "EVO-001")], { references: { thread: "ENGINE-MAIL-001" } }))).toEqual({ outcome: "played" });
    expect(mail.mock.mailbox(mail.runId, engager1).length).toBe(before1 + 2);
    expect(mail.mock.mailbox(mail.runId, engager3).length).toBe(before3 + 1);
  });

  it("changes each attendee's calendar for invite, accept, decline, reschedule and end, and notifies subscribed users", async () => {
    const { calendar } = running.outlook;
    const made = await callMock(`${running.addresses["outlook-calendar"]}/v1.0`, running.certificate.toString("utf8"), {
      method: "POST", path: "/subscriptions", token: calendar.tokens[engager1],
      json: { changeType: "created,updated,deleted", notificationUrl: receiverUrl, resource: "me/events", expirationDateTime: new Date(Date.now() + 3_600_000).toISOString(), clientState: "e".repeat(44) },
    });
    expect(made.status).toBe(201);
    const people = [person("organiser", "GOV-003"), person("attendee", "EVO-001"), person("attendee", "EVO-003")];
    const meeting = { itemId: "ENGINE-MEETING-001" };
    const heldBy = (userId: string) => calendar.mock.calendar(calendar.runId, userId).filter((entry) => entry.id.includes("ENGINE-MEETING-001"));
    notified.length = 0;
    expect(await play("SYS-021", calendar.runId, event("calendar.invite", "invite", meeting, people))).toEqual({ outcome: "played" });
    expect(heldBy(engager1)).toHaveLength(1);
    expect(heldBy(engager3)).toHaveLength(1);
    expect(notified.length).toBeGreaterThanOrEqual(1);
    expect(await play("SYS-021", calendar.runId, event("calendar.invite", "accept", meeting, [person("responder", "EVO-001")], { references: { meeting: "ENGINE-MEETING-001" } }))).toEqual({ outcome: "played" });
    expect(heldBy(engager1)[0].attendees.find((attendee) => attendee.emailAddress.address === "evo-001@evo-sim.example")?.status.response).toBe("accepted");
    expect(await play("SYS-021", calendar.runId, event("calendar.invite", "decline", meeting, [person("responder", "EVO-003")], { references: { meeting: "ENGINE-MEETING-001" } }))).toEqual({ outcome: "played" });
    const newAt = new Date(Date.now() + 2 * 86_400_000).toISOString();
    expect(await play("SYS-021", calendar.runId, event("calendar.invite", "reschedule", meeting, people, { references: { meeting: "ENGINE-MEETING-001" }, details: { new_at: newAt } }))).toEqual({ outcome: "played" });
    expect(Date.parse(`${heldBy(engager3)[0].start.dateTime.slice(0, 19)}Z`)).toBe(Date.parse(newAt.slice(0, 19) + "Z"));
    expect(await play("SYS-021", calendar.runId, event("calendar.end", "meeting", meeting, people, { references: { meeting: "ENGINE-MEETING-001" } }))).toEqual({ outcome: "played" });
    expect(notified.length).toBeGreaterThanOrEqual(5);
  });
});

describe("OM-07 intake class cap (grant and refusal)", () => {
  it("delivers mail at sensitive and refuses mail above it as target-refused, in no mailbox", async () => {
    const { mail } = running.outlook;
    const before = mail.mock.mailbox(mail.runId, engager1).length;
    expect(await play("SYS-002", mail.runId, event("mail.send", "send", { itemId: "ENGINE-MAIL-SENSITIVE", sensitivity: "sensitive", dataClass: "sensitive" }, [person("from", "GOV-002"), person("to", "EVO-001")]))).toEqual({ outcome: "played" });
    expect(await play("SYS-002", mail.runId, event("mail.send", "send", { itemId: "ENGINE-MAIL-RESTRICTED", sensitivity: "restricted", dataClass: "restricted" }, [person("from", "GOV-002"), person("to", "EVO-001")]))).toEqual({ outcome: "target-refused", reason: "class-above-target" });
    const held = mail.mock.mailbox(mail.runId, engager1);
    expect(held.length).toBe(before + 1);
    expect(held.some((message) => message.id.includes("ENGINE-MAIL-RESTRICTED"))).toBe(false);
  });

  it("delivers a general-personal meeting, and refuses a sensitive one and an unknown meeting as target-refused", async () => {
    const { calendar } = running.outlook;
    const people = [person("organiser", "GOV-004"), person("attendee", "EVO-001")];
    expect(await play("SYS-021", calendar.runId, event("calendar.invite", "invite", { itemId: "ENGINE-MEETING-PERSONAL", dataClass: "general-personal" }, people))).toEqual({ outcome: "played" });
    expect(await play("SYS-021", calendar.runId, event("calendar.invite", "invite", { itemId: "ENGINE-MEETING-SENSITIVE", sensitivity: "sensitive", dataClass: "sensitive" }, people))).toEqual({ outcome: "target-refused", reason: "class-above-target" });
    expect(await play("SYS-021", calendar.runId, event("calendar.invite", "accept", { itemId: "ENGINE-MEETING-UNKNOWN" }, [person("responder", "EVO-001")], { references: { meeting: "ENGINE-MEETING-UNKNOWN" } }))).toEqual({ outcome: "target-refused", reason: "unknown-meeting" });
    const ids = calendar.mock.calendar(calendar.runId, engager1).map((entry) => entry.id);
    expect(ids.some((id) => id.includes("ENGINE-MEETING-PERSONAL"))).toBe(true);
    expect(ids.some((id) => id.includes("ENGINE-MEETING-SENSITIVE") || id.includes("ENGINE-MEETING-UNKNOWN"))).toBe(false);
  });
});

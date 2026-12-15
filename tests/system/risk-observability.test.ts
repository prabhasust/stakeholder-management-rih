// F-023 T029 (FR-021, FR-024): every risk reply carries its request id, the store calls and log lines of that request
// carry the same id, a refusal is logged, and no log line holds a title, description, actions text or clearing note.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { laidRisk, riskDoors } from "../support/risk-doors";
import { newRiskBody, READ_CASES, users, versionOfRisk, WRITE_CASES } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Runs one call and returns its reply with every line the backend and connector wrote meanwhile. */
async function capturing(call: () => Promise<DoorReply>): Promise<{ reply: DoorReply; lines: string[] }> {
  const lines: string[] = [];
  const spies = [process.stdout, process.stderr].map((stream) => {
    const original = stream.write.bind(stream);
    return vi.spyOn(stream, "write").mockImplementation(((chunk: string | Uint8Array, ...rest: unknown[]) => {
      lines.push(...String(chunk).split("\n").filter((line) => line !== ""));
      return original(chunk as never, ...(rest as []));
    }) as typeof stream.write);
  });
  try {
    return { reply: await call(), lines };
  } finally {
    for (const spy of spies) spy.mockRestore();
  }
}

function expectSameId(reply: DoorReply, lines: string[], door: string): void {
  expect(reply.headers["x-request-id"], door).toBe(reply.requestId);
  expect(lines.filter((line) => line.includes(reply.requestId)).length, `${door}: a log line`).toBeGreaterThan(0);
  const storeCalls = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId);
  expect(storeCalls.length, `${door}: store calls`).toBeGreaterThan(0);
}

describe("T029 one request id through reply, store calls and logs (FR-021)", () => {
  it.each(READ_CASES.map((readCase) => [readCase.door, readCase] as const))("fr_021 %s", async (door, readCase) => {
    const token = await system.tokenFor(readCase.user());
    const { reply, lines } = await capturing(() => readCase.call(system, token));
    expect(reply.status, `${door}: ${reply.text}`).toBe(200);
    expectSameId(reply, lines, door);
  });

  it.each(WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const))("fr_021 %s", async (door, writeCase) => {
    system.records.reset();
    const token = await system.tokenFor(writeCase.user());
    const send = await writeCase.prepare(system, token);
    const { reply, lines } = await capturing(send);
    expect(reply.status, `${door}: ${reply.text}`).toBe(writeCase.success);
    expectSameId(reply, lines, door);
  });

  it("fr_021 a refused change is logged with its request id", async () => {
    system.records.reset();
    const risk = laidRisk("RSK-READY");
    const lead = await system.tokenFor(users().lead);
    const version = await versionOfRisk(system, lead, risk.id);
    const reader = await system.tokenFor(users().execFull);
    const reply = await riskDoors.change(system, reader, "PATCH", `/${risk.id}`, { actions: "x" }, { version });
    expect(reply.status, reply.text).toBe(403);
    // F-006 writes a refusal to the access log, not to the process output.
    const logged = system.records.accessLogRows().filter((row) => JSON.stringify(row).includes(reply.requestId));
    expect(logged).toHaveLength(1);
    expect(logged[0]).toMatchObject({ srih_outcome: "refused" });
  });

  it("fr_024 no log line holds a risk's title, description, actions or clearing note", async () => {
    system.records.reset();
    // Marked texts, so any appearance in a log is certain to be a leak.
    const secret = () => `zq-marked-${randomUUID()}`;
    const texts = { title: secret(), description: secret(), actions: secret(), note: secret() };
    const token = await system.tokenFor(users().lead);
    const all: string[] = [];
    const run = async (call: () => Promise<DoorReply>, status: number) => {
      const { reply, lines } = await capturing(call);
      expect(reply.status, reply.text).toBe(status);
      all.push(...lines);
      return reply.body as { id: string; version: string; risk: { version: string } };
    };
    const { title, description, actions } = texts;
    const created = await run(() => riskDoors.change(system, token, "POST", "", newRiskBody({ title, description, actions })), 201);
    const escalated = await run(() => riskDoors.change(system, token, "PUT", `/${created.id}/escalation`, { level: "elt" }, { version: created.version }), 200);
    await run(() => riskDoors.change(system, token, "POST", `/${created.id}/escalation/clear`, { note: texts.note }, { version: escalated.risk.version }), 200);
    await run(() => riskDoors.get(system, token, created.id), 200);
    await run(() => riskDoors.list(system, token, { q: title.slice(0, 40) }), 200);
    expect(all.length).toBeGreaterThan(0);
    const everything = `${all.join("\n")}\n${JSON.stringify(system.records.requestLog())}`;
    for (const text of Object.values(texts)) expect(everything).not.toContain(text.slice(0, 40));
  });
});

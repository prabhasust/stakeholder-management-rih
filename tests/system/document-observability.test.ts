// F-024 T032 (FR-021, FR-024, FR-006, T-12): every document reply carries its request id, the store calls and log lines of
// that request carry the same id, a refusal is logged, and no log line, request log or temp file holds a title, a file
// name, file content or its base64. Fully green at T091.
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, laidDocument, READ_CASES, requireAddress, uploadBodyOf, uploadCase, userOf, WRITE_CASES } from "../support/document-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Runs one call and returns its reply with every line the backend and connectors wrote meanwhile. */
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

describe("T032 one request id through reply, store calls and logs (FR-021)", () => {
  it.each(READ_CASES.map((readCase) => [readCase.door, readCase] as const))("fr_021 %s", async (door, readCase) => {
    const token = await system.tokenFor(readCase.user());
    const { reply, lines } = await capturing(() => readCase.call(system, token));
    expect(reply.status, `${door}: ${reply.text.slice(0, 200)}`).toBe(200);
    expectSameId(reply, lines, door);
  });

  it.each(WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const))("fr_021 %s", async (door, writeCase) => {
    system.records.reset();
    const token = await system.tokenFor(writeCase.user());
    const send = await writeCase.prepare(system, token);
    const { reply, lines } = await capturing(send);
    expect(reply.status, `${door}: ${reply.text.slice(0, 200)}`).toBe(writeCase.success);
    expectSameId(reply, lines, door);
  });

  it("fr_021 a refused change is logged with its request id", async () => {
    system.records.reset();
    const document = laidDocument("DOC-TYPE-BRIEFING-NOTE");
    const reader = await system.tokenFor(userOf("execFull"));
    const version = system.records.readVersion("srih_documents", document.id) ?? "1";
    const reply = await documentDoors.change(system, reader, requireAddress(system, document.id), "PATCH", "", { title: "x" }, { version });
    expect(reply.status, reply.text).toBe(403);
    // F-006 writes a refusal to the access log, not to the process output.
    const logged = system.records.accessLogRows().filter((row) => JSON.stringify(row).includes(reply.requestId));
    expect(logged).toHaveLength(1);
    expect(logged[0]).toMatchObject({ srih_outcome: "refused" });
  });
});

/** Every file under the temporary folder written since the test began, to a depth of two, with its text. */
function newTempText(since: number): string[] {
  const found: string[] = [];
  const walk = (folder: string, depth: number) => {
    // A folder this process may not list (a system folder under the temporary folder) is one the backend, which runs as
    // the same user, could not have written into either.
    let names: string[];
    try { names = readdirSync(folder); } catch { return; }
    for (const name of names) {
      const path = join(folder, name);
      let info;
      try { info = statSync(path); } catch { continue; }
      if (info.isDirectory() && depth < 2) walk(path, depth + 1);
      else if (info.isFile() && info.mtimeMs >= since && info.size < 8_000_000) {
        try { found.push(readFileSync(path, "latin1")); } catch { /* a file that vanished or is not readable holds nothing of ours */ }
      }
    }
  };
  walk(tmpdir(), 0);
  return found;
}

describe("T032 nothing of a document is logged or left behind (FR-006, T-12)", () => {
  it("fr_024 no log line, request log or temp file holds a title, file name, file text or its base64", async () => {
    system.records.reset();
    const since = Date.now();
    const marked = () => `zq-marked-${randomUUID()}`;
    const texts = { title: marked(), fileName: `${marked()}.txt`, content: marked() };
    const token = await system.tokenFor(userOf("lead"));
    const all: string[] = [];
    const run = async (call: () => Promise<DoorReply>, status: number) => {
      const { reply, lines } = await capturing(call);
      expect(reply.status, reply.text.slice(0, 200)).toBe(status);
      all.push(...lines);
      return reply;
    };
    const body = uploadBodyOf(uploadCase("UPL-TXT-OK"), { title: texts.title, fileName: texts.fileName, content: Buffer.from(texts.content).toString("base64") });
    const stored = await run(() => documentDoors.upload(system, token, body), 201);
    const address = { driveId: stored.body.document.driveId as string, itemId: stored.body.document.itemId as string };
    await run(() => documentDoors.get(system, token, address), 200);
    await run(() => documentDoors.history(system, token, address), 200);
    await run(() => documentDoors.content(system, token, address), 200);
    await run(() => documentDoors.tab(system, token, String(body.parentTable), String(body.parentId), { q: texts.title.slice(0, 40) }), 200);
    expect(all.length).toBeGreaterThan(0);
    const everything = `${all.join("\n")}\n${JSON.stringify(system.records.requestLog())}\n${JSON.stringify(system.documents.requestLog())}\n${newTempText(since).join("\n")}`;
    for (const text of [texts.title, texts.fileName, texts.content, Buffer.from(texts.content).toString("base64")]) expect(everything).not.toContain(text.slice(0, 40));
  }, 120_000); // five door calls and a walk of the temporary folder, which is slow on a loaded machine
});

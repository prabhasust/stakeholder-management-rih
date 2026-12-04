// F-013 FR-001, FR-002, Story 1 scenario 3; contracts/local-system.md LS-04, LS-05 (PR feedback 1, B6 and W12).
// The start loop over small stand-in parts: a part that starts but fails its readiness check is stopped and its port
// freed, and a part that hangs fails the start when the time runs out instead of holding it.
import { createServer, type Server } from "node:net";
import { describe, expect, it } from "vitest";
import { startSteps } from "../../scripts/local-system/start-system";
import type { StartedPart, SystemContext, SystemPart } from "../../scripts/local-system/system-definition";

const context = () => ({ addresses: {} }) as unknown as SystemContext;

function listen(server: Server, port = 0): Promise<number> {
  return new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(port, "127.0.0.1", () => done((server.address() as { port: number }).port));
  });
}

/** True when nothing listens on the port: a new server can take it. */
async function portIsFree(port: number): Promise<boolean> {
  const probe = createServer();
  try {
    await listen(probe, port);
    await new Promise((done) => probe.close(done));
    return true;
  } catch {
    return false;
  }
}

/** A part that listens on a free port, then fails or passes its readiness check. */
function listeningPart(name: string, readiness: "passes" | "fails", ports: number[]): SystemPart {
  return {
    name,
    async start(): Promise<StartedPart> {
      const server = createServer();
      ports.push(await listen(server));
      return {
        name, url: `http://127.0.0.1:${ports.at(-1)}`,
        ready: async () => { if (readiness === "fails") throw new Error(`${name} is not ready.`); },
        stop: () => new Promise((done) => server.close(() => done())),
      };
    },
  };
}

describe("a part that starts but fails its readiness check", () => {
  it("is stopped, so its port is free, and the failure names it", async () => {
    const ports: number[] = [];
    const lines: string[] = [];
    const outcome = await startSteps([listeningPart("not-ready", "fails", ports)], context(), (line) => lines.push(line), 10_000);

    expect(outcome.failure).toEqual({ part: "not-ready", reason: "not-ready is not ready." });
    expect(outcome.started).toEqual([]);
    expect(lines).toEqual(['local-start: part=not-ready result=failure reason="not-ready is not ready."']);
    expect(await portIsFree(ports[0])).toBe(true);
  });

  it("leaves the parts started before it for the caller to stop, and starts no later step", async () => {
    const ports: number[] = [];
    const later = listeningPart("later", "passes", ports);
    const outcome = await startSteps(
      [listeningPart("first", "passes", ports), listeningPart("not-ready", "fails", ports), later],
      context(), () => undefined, 10_000,
    );
    expect(outcome.started.map((part) => part.name)).toEqual(["first"]);
    expect(ports).toHaveLength(2);
    expect(await portIsFree(ports[1])).toBe(true);
    await outcome.started[0].stop();
  });
});

describe("a part that hangs", () => {
  it("fails the start when the time runs out, with the time-limit reason", async () => {
    const hangs: SystemPart = { name: "hangs", start: () => new Promise(() => undefined) };
    const lines: string[] = [];
    const startedAt = Date.now();
    const outcome = await startSteps([hangs], context(), (line) => lines.push(line), 200);

    expect(Date.now() - startedAt).toBeLessThan(2_000);
    expect(outcome.failure).toEqual({ reason: "The start took longer than 5 minutes." });
    expect(lines).toEqual(['local-start: result=failure reason="The start took longer than 5 minutes."']);
  });

  it("stops a part of the same step that finishes starting after the time ran out", async () => {
    const ports: number[] = [];
    let finishStarting: () => void = () => undefined;
    const slow = listeningPart("slow", "passes", ports);
    const late: SystemPart = {
      name: "late",
      start: async (ctx) => { await new Promise<void>((done) => { finishStarting = done; }); return slow.start(ctx); },
    };
    const outcome = await startSteps([{ together: [late] }], context(), () => undefined, 100);
    expect(outcome.failure?.reason).toBe("The start took longer than 5 minutes.");

    finishStarting();
    await expect.poll(() => ports.length).toBe(1);
    await expect.poll(() => portIsFree(ports[0])).toBe(true);
  });
});

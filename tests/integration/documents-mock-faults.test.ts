// The mock half of T-FLT-01 to T-FLT-05, T-MOV-08 and T-MOV-09: the five F-002 fault modes give Graph-shaped replies on
// the routes the connector uses; the move delay holds the copy monitor and a same-drive move; the fail step fails the
// named step only, for every call or for a count of calls (FR-020, FR-014, SIM-MCK-05, SIM-M365-02).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DocumentsRun } from "../../mocks/document-store/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { graphReplyProblems, startDocumentsMock, type RunningDocumentsMock } from "../helpers/documents-mock-harness";

const MINUTE = 60_000;
let now = Date.parse("2026-12-03T00:00:00Z");
const clock = { now: () => new Date(now) };

let running: RunningDocumentsMock;
beforeAll(async () => {
  running = await startDocumentsMock({ manager: new MockRunManager(100, { time: clock }), slowDelayMilliseconds: 150, retryAfterSeconds: 7 });
});
afterAll(async () => { await running.close(); });

type Item = { id: string; name: string; file?: unknown };
const as = (run: DocumentsRun) => (method: string, path: string, options?: Parameters<RunningDocumentsMock["send"]>[4]) =>
  running.send(run.tokens["SEED-USER-004"], "delegated", method, path, options);

async function folderId(run: DocumentsRun, scope: string, level: string): Promise<string> {
  const reply = await as(run)("GET", `/v1.0/drives/drive-${scope}/items/root/children`);
  return ((reply.body as { value: Item[] }).value.find((item) => item.name === level) as Item).id;
}

async function firstFile(run: DocumentsRun, scope: string, level: string): Promise<Item> {
  const reply = await as(run)("GET", `/v1.0/drives/drive-${scope}/items/${await folderId(run, scope, level)}/children`);
  return (reply.body as { value: Item[] }).value.filter((item) => item.file !== undefined)[0];
}

async function stagingId(run: DocumentsRun, scope: string, level: string): Promise<string> {
  const reply = await as(run)("GET", `/v1.0/drives/drive-${scope}/items/${await folderId(run, scope, level)}/children`);
  return ((reply.body as { value: Item[] }).value.find((item) => item.name === "_srih-move") as Item).id;
}

describe("the five fault modes give Graph-shaped replies (T-FLT-01 to T-FLT-05, mock half)", () => {
  it("down: 503 serviceNotAvailable on every route", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    running.manager.setFault(run.runId, "down");
    for (const path of ["/v1.0/sites/site-srih-hub/drives", "/v1.0/drives/drive-network/items/root/children", "/v1.0/drives/drive-network/items/sim-anything"]) {
      const reply = await as(run)("GET", path);
      expect(reply.status, path).toBe(503);
      expect((reply.body as { error: { code: string } }).error.code).toBe("serviceNotAvailable");
      expect(graphReplyProblems("getItem", 503, reply.body)).toEqual([]);
    }
  });

  it("throttled: 429 activityLimitReached with the run's Retry-After", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    running.manager.setFault(run.runId, "throttled");
    const reply = await as(run)("GET", "/v1.0/drives/drive-network/items/root/children");
    expect(reply.status).toBe(429);
    expect(reply.headers["retry-after"]).toBe("7");
    expect((reply.body as { error: { code: string } }).error.code).toBe("activityLimitReached");
    expect(graphReplyProblems("listChildren", 429, reply.body)).toEqual([]);
  });

  it("slow: waits the slow delay, then gives the normal reply", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    running.manager.setFault(run.runId, "slow");
    const started = performance.now();
    const reply = await as(run)("GET", "/v1.0/sites/site-srih-hub/drives");
    expect(performance.now() - started).toBeGreaterThanOrEqual(140);
    expect(reply.status).toBe(200);
    expect(graphReplyProblems("listDrives", 200, reply.body)).toEqual([]);
  });

  it("bad_data: a 200 whose body is the malformed fixture, not JSON", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    running.manager.setFault(run.runId, "bad_data");
    const reply = await as(run)("GET", "/v1.0/drives/drive-network/items/root/children");
    expect(reply.status).toBe(200);
    expect(reply.body).toBeUndefined();
    expect(reply.bytes.toString("utf8")).toBe('{"unfinished": [1, 2');
  });

  it("duplicate: the same item twice in a listChildren page", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    const folder = await folderId(run, "network", "general");
    running.manager.setFault(run.runId, "duplicate");
    const reply = await as(run)("GET", `/v1.0/drives/drive-network/items/${folder}/children`);
    expect(reply.status).toBe(200);
    const ids = (reply.body as { value: Item[] }).value.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length - 1);
  });
});

describe("the move delay (T-MOV-08, mock half)", () => {
  it("keeps the copy monitor inProgress and a same-drive move at 503 until the delay has passed on the run's clock", async () => {
    const run = running.mock.createRun("SEED-USER-004", { moveDelayMinutes: 15 });
    const file = await firstFile(run, "network", "general");
    const copy = await as(run)("POST", `/v1.0/drives/drive-network/items/${file.id}/copy`, {
      body: { parentReference: { driveId: "drive-retail-facing", id: await stagingId(run, "retail-facing", "general") }, name: file.name },
    });
    expect(copy.status).toBe(202);
    const monitor = String(copy.headers.location);
    expect((await running.send(undefined, "delegated", "GET", monitor)).body).toMatchObject({ status: "inProgress" });

    const moved = await as(run)("PATCH", `/v1.0/drives/drive-network/items/${file.id}`, { body: { parentReference: { id: await folderId(run, "network", "sensitive") } } });
    expect(moved.status).toBe(503);

    now += 14 * MINUTE;
    expect((await running.send(undefined, "delegated", "GET", monitor)).body).toMatchObject({ status: "inProgress" });
    now += 2 * MINUTE;
    const done = await running.send(undefined, "delegated", "GET", monitor);
    expect(done.body).toMatchObject({ status: "completed" });
    expect(graphReplyProblems("getCopyStatus", 200, done.body)).toEqual([]);
  });
});

describe("the fail step (T-MOV-09, mock half)", () => {
  it("fails only the named step, every time when no count is given", async () => {
    const run = running.mock.createRun("SEED-USER-004", { failStep: { step: "remove_old_item" } });
    const file = await firstFile(run, "network", "general");
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect((await as(run)("DELETE", `/v1.0/drives/drive-network/items/${file.id}`)).status).toBe(503);
    }
    const copy = await as(run)("POST", `/v1.0/drives/drive-network/items/${file.id}/copy`, {
      body: { parentReference: { driveId: "drive-retail-facing", id: await stagingId(run, "retail-facing", "general") }, name: file.name },
    });
    expect(copy.status).toBe(202);
    expect((await as(run)("GET", `/v1.0/drives/drive-network/items/${file.id}`)).status).toBe(200);
  });

  it("fails the step the counted number of times, then lets it work", async () => {
    const run = running.mock.createRun("SEED-USER-004", { failStep: { step: "copy", count: 2 } });
    const file = await firstFile(run, "network", "general");
    const copy = async () => as(run)("POST", `/v1.0/drives/drive-network/items/${file.id}/copy`, {
      body: { parentReference: { driveId: "drive-retail-facing", id: await stagingId(run, "retail-facing", "general") }, name: file.name },
    });
    expect((await copy()).status).toBe(503);
    expect((await copy()).status).toBe(503);
    expect((await copy()).status).toBe(202);
  });

  it("fails promote: the move out of _srih-move into the target folder", async () => {
    const run = running.mock.createRun("SEED-USER-004", { failStep: { step: "promote", count: 1 } });
    const file = await firstFile(run, "network", "general");
    const staging = await stagingId(run, "network", "sensitive");
    const sensitive = await folderId(run, "network", "sensitive");
    // Into the staging sub-folder is not a promote; out of it into its parent is.
    expect((await as(run)("PATCH", `/v1.0/drives/drive-network/items/${file.id}`, { body: { parentReference: { id: staging } } })).status).toBe(200);
    expect((await as(run)("PATCH", `/v1.0/drives/drive-network/items/${file.id}`, { body: { parentReference: { id: sensitive } } })).status).toBe(503);
    expect((await as(run)("PATCH", `/v1.0/drives/drive-network/items/${file.id}`, { body: { parentReference: { id: sensitive } } })).status).toBe(200);
  });
});

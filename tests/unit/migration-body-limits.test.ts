// T007 (TS-05 and TS-17, the 413 parts; FR-003, US1-s1; CR-F033-05): the two F-033 doors that take a large body have
// their own limits, and a body one character over is refused before anything is read. Every other route keeps its
// earlier limit. Test-only: it calls the started backend as a seeded user, as the web app would.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_BATCH_LIMIT = 2_100_000;
const ATTACH_DOCUMENT_LIMIT = 210_000;
const USUAL_LIMIT = 4_000;
const A_SESSION = "5eed0033-0000-4000-8000-000000000001";

/** A JSON object body of exactly `length` characters: `{"x":"` + filler + `"}` is 8 characters of frame. */
const bodyOfLength = (length: number): string => `{"x":"${"a".repeat(length - 8)}"}`;

let system: StartedSystem;
let steward: string;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  const user = seededUsers().find((candidate) => candidate.roles.includes("data_steward"))!;
  steward = await system.tokenFor(user.hubUserId);
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-05 startMigrationBatch takes a body of at most 2,100,000 characters", () => {
  it("fr_003 answers 413 payload_too_large for 2,100,001 characters", async () => {
    const reply = await callBackend(system, steward, "POST", "/api/v1/migration/batches", { rawBody: bodyOfLength(START_BATCH_LIMIT + 1) });
    expect(reply.status).toBe(413);
    expect(reply.body.type).toMatch(/payload-too-large|payload_too_large/);
  }, 60_000);

  it("fr_003 does not answer 413 for exactly 2,100,000 characters (the door reads it and judges it)", async () => {
    const reply = await callBackend(system, steward, "POST", "/api/v1/migration/batches", { rawBody: bodyOfLength(START_BATCH_LIMIT) });
    expect(reply.status).not.toBe(413);
  }, 60_000);
});

describe("TS-17 attachSessionDocument takes a body of at most 210,000 characters", () => {
  const path = `/api/v1/knowledge-sessions/${A_SESSION}/document`;

  it("fr_025 answers 413 payload_too_large for 210,001 characters", async () => {
    const reply = await callBackend(system, steward, "POST", path, { rawBody: bodyOfLength(ATTACH_DOCUMENT_LIMIT + 1) });
    expect(reply.status).toBe(413);
    expect(reply.body.type).toMatch(/payload-too-large|payload_too_large/);
  });

  it("fr_025 does not answer 413 for exactly 210,000 characters", async () => {
    const reply = await callBackend(system, steward, "POST", path, { rawBody: bodyOfLength(ATTACH_DOCUMENT_LIMIT) });
    expect(reply.status).not.toBe(413);
  });
});

describe("CR-F033-05 every other route keeps its earlier limit", () => {
  it.each([
    ["POST", "/api/v1/knowledge-sessions"],
    ["POST", `/api/v1/knowledge-sessions/${A_SESSION}/step`],
    ["POST", "/api/v1/exports"],
  ])("fr_003 %s %s does not take the larger bodies: 4,001 characters is refused as a bad request", async (method, path) => {
    const reply = await callBackend(system, steward, method, path, { rawBody: bodyOfLength(USUAL_LIMIT + 1) });
    expect(reply.status).toBe(400);
  });
});

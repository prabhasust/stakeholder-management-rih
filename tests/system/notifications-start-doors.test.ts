// F-032 T055, closing part (T-START-01; FR-043): the started system serves the notification operations on their five paths.
// EXPECTED RED until Phase 11 wires the doors (T080 onward). It is run and its pass recorded only in T126, never before. A path is
// "served" when the started backend answers a request with no sign-in as 401, not as an unknown path (404).
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const OPERATIONS: Array<[string, string]> = [
  ["GET", "/api/v1/notifications"],
  ["GET", "/api/v1/notifications/unread-count"],
  // The contract's operation markNotificationRead is a PUT (notifications-bff.openapi.yaml).
  ["PUT", "/api/v1/notifications/00000000-0000-4000-8000-000000000001/read"],
  ["POST", "/api/v1/notifications/read-all"],
  ["GET", "/api/v1/me/notification-choices"],
];

describe("T-START-01 closing part: the five notification paths", () => {
  it.each(OPERATIONS)("fr_043 %s %s is served, and asks for a sign-in", async (method, path) => {
    const reply = await callBackend({ addresses: system.addresses, certificate: system.certificate } as never, undefined, method, path);
    expect(reply.status).toBe(401);
  });
});

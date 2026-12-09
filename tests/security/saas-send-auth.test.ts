// F-041 T022: T-AUTH-01, only a hub administrator may ask for a send, checked on every call even when a reply is kept
// (FR-012; NFR-INT-13; constitution P7).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedSourceReader } from "../helpers/saas-harness";
import {
  accessEventTypes, administratorUser, engagerUser, offersAtMock, saasCalls, withAdministratorRoleRemoved,
} from "../helpers/saas-system";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
let approved = ["general"];

beforeAll(async () => {
  system = await startSystem({ saas: { approvedDataClasses: () => approved, sourceReader: seedSourceReader() }, write: () => undefined });
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

const requestsMade = async () => (await system.saas.requests()).length;

describe("T-AUTH-01 who may ask", () => {
  it.each([["no token", undefined], ["a bad token", "not-a-token"]])("answers 401 with %s and does nothing", async (_case, token) => {
    const reply = await saasCalls(system).send(token, "COM-001");

    expect(reply.status).toBe(401);
    expect(await requestsMade()).toBe(0);
    expect(offersAtMock(system)).toEqual([]);
  }, 60_000);

  it("answers 403 to a hub user who is not an administrator, logged and sent as access.denied", async () => {
    const user = engagerUser();
    const events = system.saas.accessEvents().length;

    const reply = await saasCalls(system).send(await system.tokenFor(user.hubUserId), "COM-001");

    expect(reply.status).toBe(403);
    expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
    expect(accessEventTypes(system, events)).toEqual(["access.denied"]);
    expect(system.records.accessLogRows().filter((row) => row.srih_actinguser === user.hubUserId && row.srih_outcome === "refused")).toHaveLength(1);
    expect(await requestsMade()).toBe(0);
    expect(offersAtMock(system)).toEqual([]);
  }, 60_000);

  it.each([["202", ["general"], 202], ["422", [] as string[], 422]])(
    "does not give a kept %s to someone who is no longer an administrator", async (_case, list, status) => {
      approved = list;
      const token = await system.tokenFor(administratorUser().hubUserId);
      const key = randomUUID();
      expect((await saasCalls(system).send(token, "COM-001", { key })).status).toBe(status);
      const [made, offers] = [await requestsMade(), offersAtMock(system).length];

      await withAdministratorRoleRemoved(system, async () => {
        const events = system.saas.accessEvents().length;
        const repeat = await saasCalls(system).send(token, "COM-001", { key });

        expect(repeat.status).toBe(403);
        expect(accessEventTypes(system, events)).toEqual(["access.denied"]);
      });
      expect(await requestsMade()).toBe(made);
      expect(offersAtMock(system)).toHaveLength(offers);
    }, 90_000,
  );
});

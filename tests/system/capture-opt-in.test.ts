// Turning calendar matching on and off (TS-11; FR-006, FR-009, FR-040, FS-CAP-02, NFR-PRV-06): off for a new user, one
// action turns it on, each change is audited, nobody changes another user's, the session tick setting is held to its
// limits, and a kept reply never skips the access check (P7). Matching is switched on by the test switch.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { serveCaptureDoor } from "../../services/bff/src/api/capture-doors";
import { captureRouteOf } from "../../services/bff/src/api/capture-doors";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { sessionTickMinutesOf } from "../../services/bff/src/capture/capture-settings";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { ENGAGER01, liveRows, NOT_OPTED_IN, optInRows, readPointRows, seededUser } from "../support/capture-matching";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const PATH = "/api/v1/capture/calendar-matching";

async function asUser(userId: string) {
  const token = await system.tokenFor(userId);
  return {
    settings: () => callBackend(system, token, "GET", "/api/v1/capture/settings"),
    get: () => callBackend(system, token, "GET", PATH),
    set: (state: string, key: string = randomUUID()) =>
      callBackend(system, token, "PUT", PATH, { body: { state }, headers: { "idempotency-key": key } }),
  };
}

/** The access-log entries of one request that name one of these rows. */
const entriesNaming = (requestId: string, ids: unknown[]) => system.records.accessLogRows()
  .filter((row) => row.srih_requestid === requestId && ids.some((id) => String(row.srih_recordids).includes(String(id))));

describe("TS-11 the opt-in", () => {
  it("fr_006 a user who has never decided is off", async () => {
    const user = await asUser(NOT_OPTED_IN);
    const reply = await user.get();
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toEqual({ state: "off", since: null });
  });

  it("fr_006 one action turns it on, with an audit entry naming the new decision, and one action turns it off", async () => {
    const user = await asUser(NOT_OPTED_IN);
    const on = await user.set("on");
    expect(on.body, on.text).toEqual({ state: "on", since: expect.any(String) });
    const [row] = liveRows(optInRows(system, NOT_OPTED_IN));
    expect(row).toMatchObject({ srih_decision: "on", srih_recordedby: "user" });
    expect(entriesNaming(on.requestId, [row.srih_calendaroptinid])).toHaveLength(1);
    expect((await user.get()).body).toEqual(on.body);

    const off = await user.set("off");
    expect(off.body).toEqual({ state: "off", since: null });
    const [last] = liveRows(optInRows(system, NOT_OPTED_IN));
    expect(last).toMatchObject({ srih_decision: "off", srih_recordedby: "user" });
    expect(entriesNaming(off.requestId, [last.srih_calendaroptinid])).toHaveLength(1);
    expect(liveRows(readPointRows(system, NOT_OPTED_IN))).toEqual([]);
  });

  it("fr_006 sending the current state again changes nothing", async () => {
    const user = await asUser(ENGAGER01);
    const before = JSON.stringify(optInRows(system, ENGAGER01));
    const again = await user.set("on");
    expect(again.status, again.text).toBe(200);
    expect(again.body.state).toBe("on");
    expect(JSON.stringify(optInRows(system, ENGAGER01))).toBe(before);
  });

  it("fr_006 a change by another user changes nothing for the owner", async () => {
    const owner = JSON.stringify(optInRows(system, ENGAGER01));
    await (await asUser(NOT_OPTED_IN)).set("off");
    await (await asUser(NOT_OPTED_IN)).set("on");
    expect(JSON.stringify(optInRows(system, ENGAGER01))).toBe(owner);
  });

  it("fr_006 a state that is neither on nor off is refused", async () => {
    const reply = await (await asUser(ENGAGER01)).set("maybe");
    expect(reply.status, reply.text).toBe(400);
  });

  it("fr_009 the web app is told the tick interval, 10 minutes unless set, and that matching is available", async () => {
    const reply = await (await asUser(ENGAGER01)).settings();
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toEqual({ sessionTickMinutes: 10, calendarMatchingAvailable: true });
  });

  it.each([[undefined, 10], ["", 10], ["often", 10], ["7.5", 10], ["7", 7], ["1", 5], ["60", 15]])(
    "fr_009 a stored tick setting of %s gives %i minutes", (stored, minutes) => {
      expect(sessionTickMinutesOf(stored)).toBe(minutes);
    });
});

// The same user's token cannot lose a role mid-test on the started system, so the door is called as the server calls
// it, with the groups the next token would carry.
describe("TS-11 a kept reply never skips the access check (P7)", () => {
  const replies = { kept: createIdempotentReplies(), inFlight: new Map() };

  function put(userId: string, key: string, groups: string[] = seededUser(userId).groupIds) {
    const access = createSimulatedAccessServices("simulated", system.recordsMock)!;
    const requestId = randomUUID();
    const services = {
      access, settingsReader: createAccessSettingsReader(), diagnostics: createAccessDiagnostics(() => undefined),
      replies, calendarMatchingSwitchedOn: true, cursorKey: Buffer.alloc(32),
    };
    const served = serveCaptureDoor(services as never, {
      claims: { oid: userId, groups } as never, requestId, route: captureRouteOf("PUT", PATH)!,
      query: new URLSearchParams(), body: { state: "on" }, headers: { idempotencyKey: key },
    });
    return { served, requestId };
  }

  it("p7 a repeat after the user has lost capture is 403, logged, and writes nothing", async () => {
    const key = randomUUID();
    expect(await put(NOT_OPTED_IN, key).served).toMatchObject({ kind: "ok" });
    const before = JSON.stringify(optInRows(system, NOT_OPTED_IN));
    const executive = seededUsers().find((user) => user.roles.length === 1 && user.roles[0] === "executive")!;
    const repeat = put(NOT_OPTED_IN, key, executive.groupIds);
    expect(await repeat.served).toMatchObject({ kind: "problem", problem: { kind: "not_allowed" } });
    expect(system.records.accessLogRows().filter((row) => row.srih_requestid === repeat.requestId)).not.toEqual([]);
    expect(JSON.stringify(optInRows(system, NOT_OPTED_IN))).toBe(before);
  });

  it("p7 the same key from another capture user writes their own row and answers their own state", async () => {
    const key = randomUUID();
    const first = await put(NOT_OPTED_IN, key).served;
    await (await asUser(ENGAGER01)).set("off");
    const other = await put(ENGAGER01, key).served;
    expect(other).toMatchObject({ kind: "ok", body: { state: "on" } });
    expect(other).not.toEqual(first);
    expect(liveRows(optInRows(system, ENGAGER01))).toEqual([expect.objectContaining({ srih_decision: "on" })]);
  });
});

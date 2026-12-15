// T008 (TS-02 switch part; FR-010, NFR-001; P16): each of the four areas has an enable switch. Switched off, every door
// of that area answers 403 and is logged, and the other three areas are not refused for that reason. Switched on (the
// default in simulated mode, local and test), no door answers 403 for that reason.
// The switches are read once when the backend starts, so each case starts its own system.
import { afterEach, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { AREA_SWITCH_VARIABLES, readAreaSwitches, type AreaName } from "../../services/bff/src/api/area-doors";
import { EXPORT_ROUTES } from "../../services/bff/src/exports/routes";
import { KNOWLEDGE_ROUTES } from "../../services/bff/src/knowledge/routes";
import { MIGRATION_ROUTES } from "../../services/bff/src/migration/routes";
import { ONENOTE_ROUTES } from "../../services/bff/src/onenote/routes";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const AREAS: Record<AreaName, typeof MIGRATION_ROUTES> = {
  migration: MIGRATION_ROUTES, onenote: ONENOTE_ROUTES, knowledge: KNOWLEDGE_ROUTES, exports: EXPORT_ROUTES,
};
const AN_ID = "5eed0033-0000-4000-8000-000000000001";
/** A route row's path with each `([^/]+)` or `[^/]+` filled with an id, so it can be called. */
const pathOf = (row: { path: string }): string => row.path.replace(/\(?\[\^\/\]\+\)?/g, AN_ID);

describe("TS-02 reading the switches", () => {
  it("fr_010 an unset switch is on in simulated mode and off in any other mode (fail closed)", () => {
    expect(Object.values(readAreaSwitches({}, "simulated"))).toEqual([true, true, true, true]);
    expect(Object.values(readAreaSwitches({}, "sandbox"))).toEqual([false, false, false, false]);
    expect(Object.values(readAreaSwitches({}, "live"))).toEqual([false, false, false, false]);
  });

  it("fr_010 only the words true and false count; anything else is off", () => {
    expect(readAreaSwitches({ MIGRATION_ENABLED: "TRUE", EXPORTS_ENABLED: "1", ONENOTE_IMPORT_ENABLED: "true" }, "simulated"))
      .toEqual({ migration: false, onenote: true, knowledge: true, exports: false });
  });
});

describe("TS-02 each switch refuses its own area's doors with 403 and refuses no other area's", () => {
  let system: StartedSystem | undefined;
  const saved = Object.fromEntries(Object.values(AREA_SWITCH_VARIABLES).map((name) => [name, process.env[name]]));
  afterEach(async () => {
    await system?.stop();
    system = undefined;
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
  }, 60_000);

  const startWith = async (off: AreaName | undefined): Promise<string> => {
    for (const name of Object.values(AREA_SWITCH_VARIABLES)) process.env[name] = "true";
    if (off) process.env[AREA_SWITCH_VARIABLES[off]] = "false";
    system = await startSystem({ write: () => undefined });
    const steward = seededUsers().find((user) => user.roles.includes("data_steward"))!;
    return system.tokenFor(steward.hubUserId);
  };

  const callsOf = (area: AreaName) => AREAS[area].map((row) => ({ method: row.method, path: pathOf(row), operation: row.operation, takesBody: row.bodyLimit !== undefined }));
  const call = (token: string, door: { method: string; path: string; takesBody: boolean }) =>
    callBackend(system!, token, door.method, door.path, door.takesBody ? { body: {} } : {});

  it.each(Object.keys(AREAS) as AreaName[])("fr_010 with %s off, every %s door answers 403 and writes an access-log entry", async (area) => {
    const token = await startWith(area);
    for (const door of callsOf(area)) {
      const reply = await call(token, door);
      expect(reply.status, `${door.method} ${door.path}`).toBe(403);
      // The refusal is written to the access log under the request's own id, so a person can find it.
      const logged = system!.records.accessLogRows().filter((row) => row.srih_requestid === reply.requestId);
      expect(logged.length, `${door.method} ${door.path} has an access-log entry`).toBeGreaterThanOrEqual(1);
    }
  }, 180_000);

  it.each(Object.keys(AREAS) as AreaName[])("fr_010 with %s off, no door of the other three areas is refused 403 for that reason", async (off) => {
    const token = await startWith(off);
    for (const area of (Object.keys(AREAS) as AreaName[]).filter((name) => name !== off)) {
      for (const door of callsOf(area)) {
        const reply = await call(token, door);
        expect(reply.body?.field, `${door.method} ${door.path}`).not.toBe(area);
      }
    }
  }, 180_000);

  it("fr_010 with all four on, no door answers 403 for the switch", async () => {
    const token = await startWith(undefined);
    for (const area of Object.keys(AREAS) as AreaName[]) {
      for (const door of callsOf(area)) {
        const reply = await call(token, door);
        expect(reply.body?.field, `${door.method} ${door.path}`).not.toBe(area);
      }
    }
  }, 180_000);
});

// F-034 T030 (T-AUSE-04; FR-020, FR-022, US5-s4, I-34-01, I-34-02): `UsageReport` declares no property that can hold a name, an
// id or a record field, and no split. The reply of the usage door on a started system validates against it, and a filter
// parameter other than `week` is refused. The schema cases pass at once; the door cases fail first until T031. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { usersWithRole } from "../support/admin-doors";
import { readFileSync } from "node:fs";
import { parse } from "yaml";

const CONTRACT = "specs/034-administration/contracts/admin-bff.openapi.yaml";
const contract = loadOpenApiContract(CONTRACT);

interface Schema { type?: string; properties?: Record<string, Schema>; additionalProperties?: boolean; $ref?: string }
const document = parse(readFileSync(CONTRACT, "utf8")) as { components: { schemas: Record<string, Schema> } };
const usage = document.components.schemas.UsageReport;

/** Every property name the report may hold, nested ones included. */
function propertyNamesOf(schema: Schema): string[] {
  return Object.entries(schema.properties ?? {}).flatMap(([name, inner]) => [name, ...propertyNamesOf(inner)]);
}

describe("T-AUSE-04 the UsageReport schema", () => {
  it("fr_020 refuses any property it does not declare, at both levels", () => {
    expect(usage.additionalProperties).toBe(false);
    expect(usage.properties!.aiSuggestions.additionalProperties).toBe(false);
  });

  it("fr_020 declares only week names and counts: no name, id, person, organisation, scope, sensitivity or record field", () => {
    const names = propertyNamesOf(usage);
    expect(names.sort()).toEqual([
      "accepted", "acceptedIncludingEdited", "activeUsers", "aiSuggestions", "captures", "confirmations", "currentWeek", "earliestWeek",
      "edited", "hasActivity", "made", "pilotUsers", "rejected", "week",
    ]);
    for (const name of names) expect(name).not.toMatch(/name|id$|user$|person|organisation|scope|sensitivity|owner|email|text|title/i);
  });

  it("fr_020 a reply with a name, an id or a split is refused by the schema", () => {
    const good = { week: { start: "2026-11-30", end: "2026-12-06", timeZone: "Australia/Sydney" }, currentWeek: "2026-11-30", earliestWeek: "2024-12-02", pilotUsers: 9, activeUsers: 7, captures: 5, confirmations: 2, hasActivity: true,
      aiSuggestions: { made: 4, accepted: 2, edited: 1, rejected: 1, acceptedIncludingEdited: 3 } };
    expect(contract.validate("UsageReport", good)).toEqual([]);
    for (const extra of [{ userName: "A" }, { userIds: ["x"] }, { byScope: { team: 1 } }, { bySensitivity: {} }]) {
      expect(contract.validate("UsageReport", { ...good, ...extra }), JSON.stringify(extra)).not.toEqual([]);
    }
  });
});

describe("T-AUSE-04 the usage door", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);
  const token = () => system.tokenFor(usersWithRole("hub_administrator")[0]);

  it("fr_019 the reply validates against UsageReport, with the no-store header and the request id", async () => {
    const requestId = randomUUID();
    const reply = await callBackend(system, await token(), "GET", "/api/v1/admin/usage", { requestId });
    expect(reply.status, reply.text.slice(0, 300)).toBe(200);
    expect(contract.validate("UsageReport", reply.body)).toEqual([]);
    expect(reply.headers["cache-control"]).toBe("no-store");
    expect(reply.headers["x-request-id"]).toBe(requestId);
  });

  it.each(["scope=team", "sensitivity=general", "organisation=x", "user=x", "week=2026-11-30&scope=team", "pageSize=10"])(
    "fr_020 the parameter %s is refused, because the week is the only filter", async (query) => {
      const reply = await callBackend(system, await token(), "GET", `/api/v1/admin/usage?${query}`);
      expect(reply.status, reply.text.slice(0, 200)).toBe(400);
    });

  it("fr_020 a repeated week parameter is refused", async () => {
    const reply = await callBackend(system, await token(), "GET", "/api/v1/admin/usage?week=2026-11-30&week=2026-11-23");
    expect(reply.status).toBe(400);
  });

  it("fr_020 a body on the read door is refused", async () => {
    const reply = await callBackend(system, await token(), "GET", "/api/v1/admin/usage", { body: { scope: "team" } });
    expect(reply.status).toBe(400);
  });
});

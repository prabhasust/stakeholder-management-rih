// F-027 (T-CTR-02, personal-view part; FR-021, FR-023): every reply of the five personal-view routes, a success or a
// refusal, is a valid reply of reports-bff.openapi.yaml with no property the contract does not declare.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import type { OpenApiDocument } from "../helpers/contract-validator";
import type { TestResponse } from "../helpers/identity-mock-harness";
import { dereference } from "../helpers/openapi-refs";
import { startReportsSystem, type ReportsSystem } from "../helpers/reports-system";
import { callViews, createView, LIST_ID, newView, savedView } from "../helpers/reports-views";

const CONTRACT = "specs/027-dashboards-and-role-based/contracts/reports-bff.openapi.yaml";
const document = parse(readFileSync(CONTRACT, "utf8")) as OpenApiDocument;
/** The contract's schemas point into other features' contract files, so each is written out in full before use. */
function validatorOf(name: string) {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(dereference(CONTRACT, document.components.schemas[name]) as object);
}
const validators = Object.fromEntries(["PersonalView", "OpenedPersonalView", "PersonalViewList", "Problem"].map((name) => [name, validatorOf(name)]));

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

function expectValid(reply: TestResponse, status: number, schema: string): void {
  expect(reply.status, reply.text).toBe(status);
  const validate = validators[schema];
  expect(validate(reply.json()) ? [] : validate.errors, reply.text).toEqual([]);
}

describe("T-CTR-02 personal-view replies follow the contract", () => {
  it("fr_021 create, list, open, change and delete", async () => {
    const created = await createView(hub, "V1-NET-ENG-GEN", newView("Contract check", [{ name: "status", value: "active" }], "status"));
    expectValid(created, 201, "PersonalView");
    const { id, version } = created.json() as { id: string; version: string };

    expectValid(await callViews(hub, "V1-NET-ENG-GEN", `?listId=${LIST_ID}`), 200, "PersonalViewList");
    expectValid(await callViews(hub, "V1-NET-ENG-GEN", `/${id}`), 200, "OpenedPersonalView");
    const renamed = await callViews(hub, "V1-NET-ENG-GEN", `/${id}`, { method: "PATCH", body: { name: "Renamed" }, version });
    expectValid(renamed, 200, "PersonalView");

    const newVersion = (renamed.json() as { version: string }).version;
    const deleted = await callViews(hub, "V1-NET-ENG-GEN", `/${id}`, { method: "DELETE", version: newVersion });
    expect([deleted.status, deleted.text]).toEqual([204, ""]);
  });

  it("fr_023 refusals: invalid, hidden, taken name, stale version and no right", async () => {
    const view = await savedView(hub, "V1-NET-ENG-GEN", newView("Taken"));

    expectValid(await createView(hub, "V1-NET-ENG-GEN", { ...newView("Extra"), owner: "someone" }), 400, "Problem");
    expectValid(await createView(hub, "V1-NET-ENG-GEN", newView("Taken")), 409, "Problem");
    expectValid(await callViews(hub, "V2-NET-ENG-RES", `/${view.id}`), 404, "Problem");
    expectValid(await callViews(hub, "V1-NET-ENG-GEN", `/${view.id}`, { method: "PATCH", body: { name: "Late" }, version: 'W/"0"' }), 412, "Problem");
    expectValid(await createView(hub, "V8-ADMIN", newView("No right")), 403, "Problem");
  });
});

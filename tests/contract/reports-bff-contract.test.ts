// F-027 T028 (T-CTR-02): every reply of the three dashboard routes, for every fixed viewer, is a valid reply of
// reports-bff.openapi.yaml with no property the contract does not declare, and no request may add a parameter.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import type { OpenApiDocument } from "../helpers/contract-validator";
import { dereference } from "../helpers/openapi-refs";
import {
  DASHBOARDS, figuresOfReply, rowsPath, startReportsSystem, VIEW_IDS, viewPath, VIEWER_KEYS, type HubReply, type ReportsSystem,
} from "../helpers/reports-system";

const CONTRACT = "specs/027-dashboards-and-role-based/contracts/reports-bff.openapi.yaml";
const document = parse(readFileSync(CONTRACT, "utf8")) as OpenApiDocument;
/** The contract's schemas point into other features' contract files, so each is written out in full before use. */
function validatorOf(name: string) {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(dereference(CONTRACT, document.components.schemas[name]) as object);
}
const validators = Object.fromEntries(["DashboardsAccess", "DashboardView", "FigureRowsPage", "Problem"].map((name) => [name, validatorOf(name)]));

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

function expectValid(reply: HubReply, schemaOfSuccess: string, what: string): void {
  const validate = validators[reply.status === 200 ? schemaOfSuccess : "Problem"];
  expect([200, 403], what).toContain(reply.status);
  expect(validate(reply.body) ? [] : validate.errors, what).toEqual([]);
}

describe("T-CTR-02 replies follow the contract", () => {
  it.each(VIEWER_KEYS)("%s", async (viewer) => {
    expectValid(await hub.get(viewer, DASHBOARDS), "DashboardsAccess", `${viewer} access`);
    for (const view of VIEW_IDS) {
      const reply = await hub.get(viewer, viewPath(view));
      expectValid(reply, "DashboardView", `${viewer} ${view}`);
      // The first figure of each area that counts something, or one refused request for a view not opened.
      const figures = reply.status === 200 ? Object.entries(figuresOfReply(reply.body)).filter(([, count]) => count > 0) : [];
      const firstOfEachArea = [...new Map(figures.map(([figure]) => [figure.split("/")[0], figure])).values()];
      for (const figure of reply.status === 200 ? firstOfEachArea : ["outstanding-commitments/state:open"]) {
        expectValid(await hub.get(viewer, rowsPath(view, figure)), "FigureRowsPage", `${viewer} ${view} ${figure}`);
      }
    }
  }, 120_000);

  it.each([
    `${DASHBOARDS}?extra=1`, viewPath("engager", { extra: "1" }), rowsPath("engager", "outstanding-commitments/state:open", { extra: "1" }),
  ])("refuses an undeclared parameter: %s", async (path) => {
    const reply = await hub.get("V1-NET-ENG-GEN", path);
    expect(reply.status).toBe(400);
    expect(validators.Problem(reply.body)).toBe(true);
  });
});

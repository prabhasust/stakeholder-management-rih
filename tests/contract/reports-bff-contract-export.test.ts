// F-027 T070 (T-CTR-02 export parts): every reply of the two export routes, for every fixed viewer, follows
// reports-bff.openapi.yaml (the file's headers, or the problem body), and no request may add a property.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import type { OpenApiDocument } from "../helpers/contract-validator";
import type { TestResponse } from "../helpers/identity-mock-harness";
import { dereference } from "../helpers/openapi-refs";
import { BOARD_PACK_PATH, boardPack, exportPath, exportView, post } from "../helpers/reports-export";
import { startReportsSystem, VIEW_IDS, VIEWER_KEYS, type ReportsSystem } from "../helpers/reports-system";

const CONTRACT = "specs/027-dashboards-and-role-based/contracts/reports-bff.openapi.yaml";
const document = parse(readFileSync(CONTRACT, "utf8")) as OpenApiDocument;

function validatorOf(schema: object) {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(schema);
}
const problem = validatorOf(dereference(CONTRACT, document.components.schemas.Problem) as object);
const headers = document.components.headers as Record<string, { schema: object }>;
const disposition = validatorOf(headers.ContentDisposition.schema);
const marking = validatorOf(headers.SensitivityMarking.schema);

/** The success media types the contract declares for one route. */
const mediaTypesOf = (path: string) => Object.keys(document.paths[path].post.responses["200"].content!);

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

function expectValid(reply: TestResponse, path: string, what: string): void {
  expect([200, 403], what).toContain(reply.status);
  expect(reply.headers["x-request-id"], what).toBeDefined();
  if (reply.status === 403) {
    expect(problem(reply.json()) ? [] : problem.errors, what).toEqual([]);
    return;
  }
  expect(reply.headers["cache-control"], what).toBe("no-store");
  expect(mediaTypesOf(path), what).toContain(reply.headers["content-type"]);
  expect(disposition(reply.headers["content-disposition"]), what).toBe(true);
  expect(marking(reply.headers["x-srih-sensitivity"]), what).toBe(true);
}

describe("T-CTR-02 export replies follow the contract", () => {
  it.each(VIEWER_KEYS)("%s", async (viewer) => {
    for (const view of VIEW_IDS) {
      for (const format of ["xlsx", "docx", "pptx"] as const) {
        expectValid(await exportView(hub, viewer, view, format), "/api/v1/dashboards/{view}/exports", `${viewer} ${view} ${format}`);
      }
    }
    expectValid(await boardPack(hub, viewer), "/api/v1/dashboards/board/board-pack", `${viewer} board pack`);
  }, 120_000);

  it.each([
    ["an extra property", exportPath("executive"), { format: "xlsx", filters: {}, extra: 1 }],
    ["an extra filter", exportPath("executive"), { format: "xlsx", filters: { extra: "1" } }],
    ["no filters", exportPath("executive"), { format: "xlsx" }],
    ["an unknown format", exportPath("executive"), { format: "csv", filters: {} }],
    ["a value of the wrong type", exportPath("executive"), { format: "xlsx", filters: { owner: 1 } }],
    ["a period the wrong way round", exportPath("executive"), { format: "xlsx", filters: { from: "2026-02-01", to: "2026-01-01" } }],
    ["a format on the board pack", BOARD_PACK_PATH, { format: "pptx", filters: {} }],
    ["an unknown view", exportPath("nothing"), { format: "xlsx", filters: {} }],
  ])("refuses %s with 400", async (_what, path, body) => {
    const reply = await post(hub, "V4-EXEC-RES", path, body);
    expect(reply.status).toBe(400);
    expect(problem(reply.json())).toBe(true);
  });

  it("refuses a missing Idempotency-Key", async () => {
    const reply = await post(hub, "V4-EXEC-RES", BOARD_PACK_PATH, { filters: {} }, { key: "not-a-uuid" });
    expect(reply.status).toBe(400);
  });
});

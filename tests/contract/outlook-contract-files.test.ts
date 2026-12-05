// T-CTR-00: the four F-017 contract files parse before any other work (FR-015, US7-s8, SIM-CON-03, SIM-MCK-01).
// Both Graph slices load through F-002's loader, both seed profiles compile with the same Ajv the framework uses,
// and each slice holds exactly the operations the port contract names: no more, so nothing unplanned is reachable.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";

const CONTRACTS = "specs/017-outlook-mail-and-calendar/contracts";
const MAIL_CONTRACT = `${CONTRACTS}/outlook-mail-graph.openapi.yaml`;
const CALENDAR_CONTRACT = `${CONTRACTS}/outlook-calendar-graph.openapi.yaml`;
const SEED_SCHEMAS = [`${CONTRACTS}/mail-seed.schema.json`, `${CONTRACTS}/calendar-seed.schema.json`];

/** Every operationId under one section (`paths` or `webhooks`) of a parsed OpenAPI document. */
function operationIdsIn(section: Record<string, unknown> | undefined): string[] {
  return Object.values(section ?? {}).flatMap((pathItem) =>
    Object.values(pathItem as Record<string, unknown>).flatMap((entry) => {
      const id = (entry as { operationId?: unknown } | null)?.operationId;
      return typeof id === "string" ? [id] : [];
    }));
}

describe("T-CTR-00 the Outlook contract files parse", () => {
  it("loads the mail slice with F-002's loader and holds exactly getMessage and getAttachment", () => {
    const contract = loadOpenApiContract(MAIL_CONTRACT);
    expect(operationIdsIn(contract.document.paths).sort()).toEqual(["getAttachment", "getMessage"]);
    expect(operationIdsIn((contract.document as unknown as { webhooks?: Record<string, unknown> }).webhooks)).toEqual([]);
  });

  it("loads the calendar slice and holds exactly the six operations and two webhooks", () => {
    const contract = loadOpenApiContract(CALENDAR_CONTRACT);
    expect(operationIdsIn(contract.document.paths).sort()).toEqual([
      "calendarViewDelta", "createSubscription", "deleteSubscription", "getEvent", "listCalendarView", "renewSubscription",
    ]);
    const webhooks = (contract.document as unknown as { webhooks?: Record<string, unknown> }).webhooks;
    expect(operationIdsIn(webhooks).sort()).toEqual(["receivingAddressCheck", "receivingChangeNotification"]);
  });

  it("compiles every schema in each slice with no error", () => {
    for (const path of [MAIL_CONTRACT, CALENDAR_CONTRACT]) {
      const contract = loadOpenApiContract(path);
      // validate() compiles the named schema; an unresolvable reference or bad keyword throws here.
      for (const name of contract.schemaNames) expect(() => contract.validate(name, {})).not.toThrow();
    }
  });

  it.each(SEED_SCHEMAS)("compiles the seed profile %s with ajv and ajv-formats in strict mode", (path) => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
    addFormats(ajv);
    // `x-data-class` is an annotation the schemas carry for people and the data-class checks; it is
    // declared here so strict mode still refuses any other unknown keyword.
    ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
    expect(() => ajv.compile(JSON.parse(readFileSync(path, "utf8")))).not.toThrow();
  });
});

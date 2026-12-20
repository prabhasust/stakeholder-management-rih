// F-027 T022 and T024 (FR-031, SIM-CON-02): what the connector specification states (operations, limits, settings, error
// handling, modes, location) is what the code does, and the connector's own SPEC.md says the same.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createReportsConnector } from "../../connectors/reports";
import { loadReportsMapping } from "../../connectors/reports/mapping";
import { REPORTS_OPERATIONS, type ReportsUserCaller } from "../../connectors/reports/port";
import type { PowerBiClient, PowerBiResponse } from "../../connectors/reports/powerbi-client";
import { readReportsSettings } from "../../connectors/reports/settings";
import { vendorFailureOf } from "../../connectors/reports/vendor-errors";

const SPECIFICATION = readFileSync("specs/027-dashboards-and-role-based/connector-specification.md", "utf8");

/** The text under `## <number>. …`, up to the next heading. */
const section = (number: number) => SPECIFICATION.split(/^## /m).find((part) => part.startsWith(`${number}. `))!;
/** The table rows of a section as their cells, without the header and rule lines. */
const tableRows = (text: string) => text.split("\n").filter((line) => line.startsWith("|")).slice(2)
  .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()));
/** The numbers written in the value cell of one row of the limits table. */
function limit(item: string): number[] {
  const row = tableRows(section(6)).find((cells) => cells[0] === item);
  if (!row) throw new Error(`The specification has no limit named ${item}.`);
  return (row[1].match(/\d[\d,]*/g) ?? []).map((text) => Number(text.replaceAll(",", "")));
}
const variableNames = (text: string) => [...new Set(text.match(/CON10_[A-Z_]+[A-Z]/g) ?? [])].sort();

const settings = readReportsSettings({});

describe("the specification's operations, settings, limits, modes and location equal the code's", () => {
  it("names the same operations", () => {
    expect(tableRows(section(3)).map((cells) => cells[0].replaceAll("`", ""))).toEqual([...REPORTS_OPERATIONS]);
  });

  it("names every setting settings.ts reads, and no other", () => {
    const readByCode = variableNames(readFileSync("connectors/reports/settings.ts", "utf8"));
    expect(readByCode.length).toBeGreaterThan(10);
    expect(variableNames(section(8))).toEqual(readByCode);
    // The comparison would notice a setting the specification lacks.
    expect(variableNames(`${section(8)} CON10_NOT_IN_THE_CODE`)).not.toEqual(readByCode);
  });

  it("states the limits the settings hold", () => {
    expect(limit("Attempt time limit")).toContain(settings.attemptTimeoutMilliseconds);
    expect(limit("View budget")[0]).toBe(settings.viewBudgetMilliseconds);
    expect(limit("Retries")[0]).toBe(settings.retryLimit);
    expect(limit("Back-off")).toEqual([settings.backOffMilliseconds, settings.jitterRatio * 100]);
    expect(limit("Breaker")).toEqual(expect.arrayContaining([settings.breakerFailureThreshold, settings.breakerOpenMilliseconds]));
    expect(limit("Request limit")).toContain(settings.requestLimit.requests);
    expect(limit("Rows")).toContain(settings.maxRows);
    expect(limit("Reply size")).toContain(settings.maxReplyBytes);
  });

  it("starts in simulated mode at the stated address, in Australia, over TLS 1.2", () => {
    expect(settings).toMatchObject({ mode: "simulated", processingLocation: "Australia", minTlsVersion: "TLSv1.2" });
    expect(section(8)).toContain(`\`CON10_SIMULATED_URL\` (\`${settings.baseUrl}\`)`);
    expect(section(8)).toContain("processing location `Australia`");
  });

  it("refuses live mode", () => {
    expect(() => createReportsConnector({ variables: { CON10_MODE: "live" } })).toThrow(/live is refused/);
  });
});

const reply = (status: number, body = ""): PowerBiResponse => ({ kind: "reply", status, headers: {}, body });

/** The responses one row of the error table stands for. */
function responsesOf(vendorReply: string): PowerBiResponse[] {
  if (vendorReply.startsWith("connection")) return [{ kind: "connection_failed" }];
  if (vendorReply.startsWith("no complete reply")) return [{ kind: "timeout" }];
  return (vendorReply.match(/^\d{3}(, \d{3})*/)?.[0].split(", ") ?? []).map((status) => reply(Number(status)));
}

describe("the specification's error handling table is what vendor-errors.ts does", () => {
  const stated = tableRows(section(7)).filter((cells) => responsesOf(cells[0]).length > 0);

  it("has a row for every status and for a lost and a late reply", () => {
    expect(stated).toHaveLength(9);
  });

  it.each(stated)("%s is %s", (vendorReply, category, retry) => {
    for (const response of responsesOf(vendorReply)) {
      expect(vendorFailureOf(response)).toMatchObject({ category: category.replaceAll("`", ""), retried: !retry.startsWith("No") });
    }
  });
});

const caller: ReportsUserCaller = { kind: "user", hubUserId: "viewer-1", token: "test-only-token", requestId: "request-1" };

/** A connector whose table reads answer with `body`. */
function connectorAnswering(body: unknown, variables: Record<string, string> = {}) {
  const client = { executeQuery: async () => reply(200, JSON.stringify(body)) } as unknown as PowerBiClient;
  return createReportsConnector({ variables, client });
}

/** One whole, contract-shaped row of the Organisations table, made from the contract's own column list. */
function organisationRow(organisationId: string): Record<string, string> {
  const values: Record<string, string> = { organisationId, scope: "network", sensitivity: "general", recordState: "active", dataClass: "general" };
  return Object.fromEntries(loadReportsMapping().columnsOf("Organisations").map((column) => [`Organisations[${column}]`, values[column]]));
}

const FIRST = "0e5a1000-0000-5000-8000-000000000001";
const SECOND = "0e5a1000-0000-5000-8000-000000000002";

const queryReply = (rows: unknown[]) => ({ results: [{ tables: [{ rows }] }] });

describe("the specification's rules for a reply body", () => {
  it("a body that is not the contract's shape is bad_data", async () => {
    for (const body of [{ results: [] }, queryReply([{ "Organisations[unlisted]": "x" }]), "not an object"]) {
      const result = await connectorAnswering(body).getViewerRows(caller, "Organisations");
      expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    }
  });

  it("more rows than CON10_MAX_ROWS is bad_data, never a cut reply", async () => {
    const two = queryReply([organisationRow(FIRST), organisationRow(SECOND)]);
    const result = await connectorAnswering(two, { CON10_MAX_ROWS: "1" }).getViewerRows(caller, "Organisations");
    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
  });

  it("the same row twice is counted once", async () => {
    const rows = [organisationRow(FIRST), organisationRow(SECOND), organisationRow(FIRST)];
    const result = await connectorAnswering(queryReply(rows)).getViewerRows(caller, "Organisations");
    if (result.status !== "success") throw new Error(`expected rows, got ${result.error.category}`);
    expect(result.value.rows.map((row) => row.organisationId)).toEqual([FIRST, SECOND]);
  });
});

describe("T024 the connector's own SPEC.md agrees with the specification", () => {
  const pointer = readFileSync("connectors/reports/SPEC.md", "utf8");

  it("names the operations, both delegated permissions as not approved, the data classes and the modes", () => {
    for (const operation of REPORTS_OPERATIONS) expect(pointer).toContain(`\`${operation}\``);
    for (const word of ["Report.Read.All", "Dataset.Read.All", "not approved", "`general`", "`sensitive`", "simulated", "sandbox", "live", "Australia"]) {
      expect(pointer).toContain(word);
    }
  });

  it("says what the simulation cannot prove and what is not built", () => {
    for (const word of ["row-level security", "rendering", "speed", "theme", "export files", "Not built", "on-behalf-of", "OI-01"]) {
      expect(pointer).toContain(word);
    }
  });
});

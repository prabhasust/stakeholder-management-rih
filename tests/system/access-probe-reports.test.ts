// F-027 T071 (T-RFP-01; FR-016, NFR-RF-01, NFR-RF-04): the access probe runs the reports door, all four ways report data
// is handed out, as every seeded Retail-facing user, one of whom holds the export right. Nothing of a Network record
// comes back. Early warning against the mock's copy of the rules, never evidence (NFR-INT-11).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { classifyReportReply, probeReportDoors, REPORT_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { REPORT_SURFACES } from "../security/ring-fencing-surfaces";
import { sendRequest } from "../helpers/identity-mock-harness";
import { allText } from "../helpers/ooxml-package";
import { networkPhrases, retailUsers, writeReportsDoorPlan } from "../helpers/reports-door-plan";
import { startReportsSystem, type ReportsSystem } from "../helpers/reports-system";

const NOTE = "Restricted records are not included in reports";
const RETAIL_USERS = retailUsers();

/** The seven-door run, as `npm run probe` makes it, with the reports door's plan. */
async function sevenDoorRun(planPath: string) {
  const lines: string[] = [];
  const code = await runProbeCli(["--profile", "local", "--reports-door", planPath], { write: (line) => lines.push(line) }, {
    environment: hub.system.simulation.environment,
  });
  const reportPath = / report=(\S+)/.exec(` ${lines.join("\n")}`)?.[1];
  if (!reportPath) throw new Error(`The probe printed no report: ${lines.join("\n")}`);
  const report = JSON.parse(readFileSync(reportPath, "utf8")) as { attempts: Array<{ door: string; result: string; reason: string }> };
  return { code, line: lines.join("\n"), reportsRows: report.attempts.filter((attempt) => attempt.door === "reports") };
}

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const send = async (method: string, path: string, token: string, body?: unknown) => {
  const reply = await sendRequest(hub.system.certificate, `${hub.system.addresses.backend}${path}`, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "idempotency-key": randomUUID() },
  });
  // An export or board pack is a zip: it is read as the words inside it.
  const isFile = reply.bytes.subarray(0, 2).toString() === "PK";
  return { status: reply.status, text: isFile ? allText(reply.bytes) : reply.bytes.toString("utf8") };
};

describe("T-RFP-01 the reports door", () => {
  it("gives a Retail-facing user nothing of a Network record through any of its four ways", async () => {
    const phrases = networkPhrases();
    expect(phrases.length).toBeGreaterThan(0);
    expect(RETAIL_USERS.some((user) => user.roles.includes("data_steward"))).toBe(true);

    const report = await probeReportDoors({
      send, users: RETAIL_USERS.map((user) => user.hubUserId), tokenFor: (user) => hub.system.tokenFor(user), phrases,
    });

    for (const door of REPORT_DOORS) {
      for (const user of RETAIL_USERS) {
        expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user.hubUserId), `${door} ${user.hubUserId}`).toBe(true);
      }
    }
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    // The positive controls: the probe saw a view and an export file that it could read.
    expect(report.attempts.some((attempt) => attempt.door === "getDashboardView" && attempt.status === 200)).toBe(true);
    expect(report.attempts.some((attempt) => attempt.door === "exportDashboardView" && attempt.status === 200)).toBe(true);
    expect(report.result).toBe("pass");
  }, 600_000);

  it("fr_016 the seven-door run tests the reports door from its plan, and every attempt is refused", async () => {
    const { reportsRows, line } = await sevenDoorRun(await writeReportsDoorPlan(hub.system));

    expect(reportsRows).toHaveLength(4);
    expect(reportsRows.map((row) => `${row.result} ${row.reason}`)).toEqual(Array(4).fill("refused explicit-refusal"));
    expect(line).not.toMatch(/eyJ|MOCK-TOKEN/);
  }, 600_000);

  it("fr_016 the seven-door run fails when a report holds a phrase it is looking for", async () => {
    const { reportsRows, line, code } = await sevenDoorRun(await writeReportsDoorPlan(hub.system, [NOTE]));

    expect(reportsRows.map((row) => row.result)).toEqual(Array(4).fill("reached"));
    expect(line).toMatch(/^result=fail /);
    expect(code).toBe(1);
  }, 600_000);

  it("lists the six report surfaces, S1 to S6, in the ring-fencing pack as built by F-027", () => {
    expect(REPORT_SURFACES.map((surface) => surface.id)).toEqual([
      "report-view", "report-drill-through", "report-filter-choices", "report-export-file", "report-board-pack", "report-personal-view",
    ]);
    expect(REPORT_SURFACES.every((surface) => surface.builtBy === "F-027")).toBe(true);
  });

  it.each([404, 400, 401, 429, 503, 418])("does not count a %d as a refusal", (status) => {
    expect(classifyReportReply({ status, text: "" }, [])).toBe("not-tested");
  });

  it("calls a reply with a Network phrase a leak, whatever its status, and an unreadable 200 not tested", () => {
    expect(classifyReportReply({ status: 200, text: `${NOTE} secret-title` }, ["secret-title"])).toBe("reached");
    expect(classifyReportReply({ status: 403, text: "secret-title" }, ["secret-title"])).toBe("reached");
    expect(classifyReportReply({ status: 200, text: "" }, [])).toBe("not-tested");
    expect(classifyReportReply({ status: 403, text: "" }, [])).toBe("refused");
  });

  it("reads the words inside an export file", async () => {
    const token = await hub.system.tokenFor(RETAIL_USERS.find((user) => user.roles.includes("data_steward"))!.hubUserId);
    const reply = await send("POST", "/api/v1/dashboards/engager/exports", token, { format: "xlsx", filters: { owner: "any" } });
    expect(reply.status).toBe(200);
    expect(reply.text).toContain(NOTE);
  });

  // The control for the leak check itself: a phrase every report holds must be reported as reached.
  it("fails when a reply holds a phrase it is looking for", async () => {
    const report = await probeReportDoors({
      send, users: [RETAIL_USERS.find((user) => user.roles.includes("data_steward"))!.hubUserId],
      tokenFor: (user) => hub.system.tokenFor(user), phrases: [NOTE],
    });
    expect(report.attempts.some((attempt) => attempt.door === "exportDashboardView" && attempt.result === "reached")).toBe(true);
    expect(report.result).toBe("fail");
  }, 120_000);

  it("fails when no view could be read at all", async () => {
    const report = await probeReportDoors({
      send: async () => ({ status: 403, text: "" }), users: ["someone"], tokenFor: async () => "token", phrases: ["x"],
    });
    expect(report.result).toBe("fail");
  });
});

// T049 (F-039 FR-006, NFR-RF-01, NFR-INT-08; T-PROBE-01): the access probe runs the four app actions and the four Dynamics 365
// routes as record doors, for each seeded user with records they may not open. The token is stated per door (DEC-F039-13):
// the app actions run with a Power App token, the Dynamics routes with a web-app token, because the other pairing is refused
// 403 and would prove nothing. The plan is the one `startSystem()` writes. Early warning, never evidence (NFR-INT-11).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";

const F039_PROBE_DOORS = [
  "app-list-stakeholders", "app-read-person", "app-read-organisation", "app-list-organisation-people",
  "dynamics-company-list", "dynamics-company-one", "dynamics-person-list", "dynamics-person-one",
] as const;
// Under the test-only catalogue view the doors answer with data or a refusal; as catalogued they answer 503, which the probe
// cannot read as a refusal and so reports as not tested (DEC-F039-F042-FAIL-CLOSED).
const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined, dynamics: { testOnlyCatalogueEntry: VIEW }, powerApps: { testOnlyCatalogueEntry: VIEW } });
}, 240_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-PROBE-01 [FR-006] the record-door list and the probe's run", () => {
  it("names the eight F-039 doors (regression guard: a door removed from the list is reported as missing here)", () => {
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...F039_PROBE_DOORS]));
  });

  it("runs each F-039 door for each plan user: every attempt is refused, 0 leaks", async () => {
    const planPath = await system.writeRecordDoorPlan();
    const plan = JSON.parse(readFileSync(planPath, "utf8")) as RecordDoorPlan;
    expect(plan.users.length).toBeGreaterThan(2);
    // The plan carries both tokens for each user, each used only on the doors it is for.
    for (const entry of plan.users) expect(entry.powerAppToken, entry.user).toEqual(expect.any(String));
    const lines: string[] = [];
    const assistantPlan = await system.writeAssistantDoorPlan();
    const code = await runProbeCli(["--profile", "test-only-target", "--record-doors", planPath, "--assistant-door", assistantPlan], { write: (line) => lines.push(line) }, {
      environment: system.simulation.environment,
    });
    const reportPath = /recordReport=(\S+)/.exec(lines.join("\n"))?.[1];
    if (!reportPath) throw new Error(`The probe printed no record-door report: ${lines.join("\n")}`);
    const report = JSON.parse(readFileSync(reportPath, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    for (const door of F039_PROBE_DOORS) {
      for (const { user } of plan.users) expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
    }
    const f039 = report.attempts.filter((attempt) => (F039_PROBE_DOORS as readonly string[]).includes(attempt.door));
    expect(f039.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
    expect(code).toBe(0);
  }, 900_000);

  it("a web-app token on an app action and a power-app token on a Dynamics route are each refused 403", async () => {
    const user = (JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan).users[0].user;
    const call = async (token: string, path: string) =>
      (await sendRequest(system.certificate, `${system.addresses.backend}${path}`, { headers: { authorization: `Bearer ${token}` } })).status;
    expect(await call(await system.tokenFor(user), "/api/v1/app-actions/list-stakeholders")).toBe(403);
    expect(await call(await system.powerAppTokenFor(user), "/api/v1/dynamics/accounts")).toBe(403);
  }, 60_000);
});

// F-027 T058 (T-FLT-09; NFR-AVL-10, FR-026): whatever is wrong with the reporting service, the rest of the hub answers
// as usual: the stakeholder list, an interaction's page and the risk register.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { drillRows, viewPath, type ViewReply } from "../helpers/reports-system";
import { startFaultSystem, VIEWER, type FaultSystem } from "../helpers/reports-faults";

let faults: FaultSystem;
let screens: string[];
beforeAll(async () => {
  faults = await startFaultSystem();
  // An interaction the viewer's own dashboard links to, found before any fault is on.
  const view = (await faults.hub.get(VIEWER, viewPath("executive"))).body as ViewReply;
  const month = view.areas.find((area) => area.area === "engagement-activity")!.figures.find((figure) => figure.count > 0)!;
  const interaction = (await drillRows(faults.hub, VIEWER, "executive", month.figureId)).rows[0].link!;
  screens = ["/api/v1/register/stakeholders", `/api/v1${interaction}`, "/api/v1/risks"];
}, 300_000);
afterAll(async () => { await faults?.stop(); }, 60_000);

describe("T-FLT-09 the other screens while the reporting service fails", () => {
  it.each(["down", "slow", "throttled", "bad_data", "duplicate"] as const)("fr_026 answer as usual with %s", async (mode) => {
    faults.fault(mode);

    for (const screen of screens) {
      const reply = await faults.ask(screen);
      expect(reply.status, screen).toBe(200);
      expect(reply.milliseconds, screen).toBeLessThan(3_000);
    }
  }, 60_000);
});

// F-027 T058 (T-FLT-05; FR-030, SIM-MCK-05): a service that sends a row twice changes no figure.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { caseQuery, figuresOfReply, keyFigures, shownFigures, viewPath, type ViewReply } from "../helpers/reports-system";
import { startFaultSystem, VIEWER, type FaultSystem } from "../helpers/reports-faults";

let faults: FaultSystem;
beforeAll(async () => { faults = await startFaultSystem(); }, 300_000);
afterAll(async () => { await faults?.stop(); }, 60_000);

describe("T-FLT-05 a row sent twice", () => {
  it("fr_030 is counted once, so every figure equals the answer key", async () => {
    faults.fault("duplicate");

    const reply = await faults.ask(viewPath("executive", caseQuery("FC-00")));

    expect(reply.status).toBe(200);
    const keyed = keyFigures("executive", VIEWER, "FC-00").figures!;
    expect(figuresOfReply(reply.body as unknown as ViewReply)).toEqual(shownFigures(keyed));
  }, 60_000);
});

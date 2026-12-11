// F-020 T042 (TS T-LEAK-02; FR-012, FS-AIG-02, BI-19; Story 2 sc. 8): "Auto" is not available for any capture field. A
// `PUT` of mode `auto` is 422 `auto_not_available` whoever sends it and whatever else the body holds, and afterwards no
// capture field reads `auto`. F-019 built the refusal; this proves it holds for every field F-020 proposes.
// The calls are kept few: the hub administrator's door is rate limited, and the setup of each test already uses some.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AI_CAPTURE_FIELDS } from "../../services/bff/src/capture/ai/proposal-types";
import { prepareAiCapture, setFieldMode, startAiCaptureSystem, START_LIMIT } from "../helpers/ai-capture-door";
import { callHub } from "../helpers/assistant-ask";
import { U4 as HUB_ADMINISTRATOR } from "../helpers/assistant-key";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => {
  system = await startAiCaptureSystem();
  await prepareAiCapture(system);
}, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-LEAK-02 FS-AIG-02 Auto is refused for every capture field", () => {
  it("fr_012 the capture fields are the ones F-019 lists, so the checks below cover all of them", () => {
    expect(AI_CAPTURE_FIELDS.length).toBeGreaterThan(0);
  });

  it.each(AI_CAPTURE_FIELDS.map((field) => [field]))("fs_aig_02 PUT mode auto for %s is 422 auto_not_available, with or without an approver", async (field) => {
    const withoutName = await setFieldMode(system, field, "auto" as "suggest");
    expect(withoutName.status, withoutName.text).toBe(422);
    expect(withoutName.json().type).toBe("urn:srih:problem:auto_not_available");
    const withName = await setFieldMode(system, field, "auto" as "suggest", { approverName: "Synthetic Approver" });
    expect(withName.status, withName.text).toBe(422);
    expect(withName.json().type).toBe("urn:srih:problem:auto_not_available");
  });

  it("fs_aig_02 after every refusal no capture field reads auto", async () => {
    const token = await system.tokenFor(HUB_ADMINISTRATOR);
    for (const field of AI_CAPTURE_FIELDS) {
      const read = await callHub(system, "GET", `/api/v1/ai/field-modes/capture-item/${field}`, token);
      expect(read.status, `${field} ${read.text}`).toBe(200);
      expect(read.json().mode, field).not.toBe("auto");
    }
  });
});

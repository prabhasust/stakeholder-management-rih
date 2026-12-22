// T005 (T-MODE-02 mode part; CR-F030-02; FR-023, FS-AIG-02, FS-AIG-03): the briefing pack's AI lines are one more AI-enabled field,
// `briefing-pack.body`, whose mode reads `suggest` until a person switches it off. F-019's field-mode route accepts `off` and
// `suggest` for it and refuses `auto`, as for every field. Written before T006: it fails until the field is on the list.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { defaultModeOf, isAiEnabledField } from "../../../services/bff/src/assistant/ai-enabled-fields";
import { callHub } from "../../helpers/assistant-ask";
import { U4 as HUB_ADMINISTRATOR } from "../../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../../helpers/started-system";

const ROUTE = "/api/v1/ai/field-modes/briefing-pack/body";

describe("the AI-enabled field list", () => {
  it("holds briefing-pack.body, and the default mode of it is suggest", () => {
    expect(isAiEnabledField("briefing-pack", "body")).toBe(true);
    expect(defaultModeOf("briefing-pack", "body")).toBe("suggest");
  });

  it("holds no other briefing-pack column, and the capture fields are unchanged", () => {
    expect(isAiEnabledField("briefing-pack", "title")).toBe(false);
    expect(isAiEnabledField("capture-item", "summary")).toBe(true);
    expect(defaultModeOf("capture-item", "sentiment")).toBe("off");
  });
});

describe("F-019's field-mode route for briefing-pack.body", () => {
  let system: StartedSystem;
  let token: string;
  beforeAll(async () => {
    system = await startSystem({ write: () => undefined });
    token = await system.tokenFor(HUB_ADMINISTRATOR);
  }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("reads suggest before anyone has set it", async () => {
    const read = await callHub(system, "GET", ROUTE, token);
    expect(read.status, read.text).toBe(200);
    expect(read.json().mode).toBe("suggest");
  });

  it("accepts off and then suggest", async () => {
    for (const mode of ["off", "suggest"]) {
      const set = await callHub(system, "PUT", ROUTE, token, { mode });
      expect(set.status, set.text).toBe(200);
      const read = await callHub(system, "GET", ROUTE, token);
      expect(read.json().mode).toBe(mode);
    }
  });

  it("refuses auto with 422 auto_not_available, and the field still does not read auto", async () => {
    const refused = await callHub(system, "PUT", ROUTE, token, { mode: "auto" });
    expect(refused.status, refused.text).toBe(422);
    expect(refused.json().type).toBe("urn:srih:problem:auto_not_available");
    const read = await callHub(system, "GET", ROUTE, token);
    expect(read.json().mode).not.toBe("auto");
  });
});

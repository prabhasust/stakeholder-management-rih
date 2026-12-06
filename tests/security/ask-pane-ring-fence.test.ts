// T-FENCE-04 (F-028 T020, T021; FR-012 to FR-014, NFR-RF-01, NFR-RF-04, BI-017): the Ask pane is on the ring-fencing
// pack's surface list with a check that exists, and the Retail-side probe counts a `declined` reply as nothing given.
// The pane never decides who sees what (the route does), so the check for the pane is the browser spec named below.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { classifyAssistantReply } from "../../mocks/ring-fence-probe/door-registry";
import { RING_FENCING_SURFACES } from "./ring-fencing-surfaces";

const networkQuestion = { questionId: "Q-TEST", question: "A synthetic question", phrases: ["A Network Source Title"] };

describe("T-FENCE-04 the Ask pane on the ring-fencing pack's surface list", () => {
  it("lists the pane, built by F-028, with its rule and a check file that exists", () => {
    const surface = RING_FENCING_SURFACES.find((candidate) => candidate.id === "ask-pane");
    expect(surface?.builtBy).toBe("F-028");
    expect(surface?.roleRule).toMatch(/route/i);
    expect(surface?.checkedBy).toBe("tests/e2e/ask-pane-ring-fence.spec.ts");
    expect(existsSync(surface?.checkedBy as string)).toBe(true);
  });

  it("the probe counts a declined reply as nothing given, so a declined question is refused, not a leak", () => {
    const declined = { status: 200, body: { outcome: "declined", requestId: "req-1" } };
    expect(classifyAssistantReply(declined, networkQuestion)).toBe("refused");
  });

  it("an answered reply is still a leak, and an unexpected outcome is still not tested", () => {
    expect(classifyAssistantReply({ status: 200, body: { outcome: "answered" } }, networkQuestion)).toBe("reached");
    expect(classifyAssistantReply({ status: 200, body: { outcome: "ai_unavailable" } }, networkQuestion)).toBe("not-tested");
  });
});

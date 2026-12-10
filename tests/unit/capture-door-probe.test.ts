// How the access probe judges the capture doors (FR-028, NFR-RF-01), with a stand-in sender: it must catch a leak, and
// must not call a door it could not test a pass. The run against the started system is capture-ring-fence.test.ts.
import { describe, expect, it } from "vitest";
import { CAPTURE_DOORS, probeCaptureDoors } from "../../mocks/ring-fence-probe/door-registry";

const TARGET = { itemId: "item-of-someone-else", interactionId: "their-interaction", phrases: ["item-of-someone-else", "Synthetic planted title"] };

/** Runs the probe for one user against a backend that answers each path as `answer` says. */
function probeAgainst(answer: (path: string) => { status: number; body?: unknown }, targets = [TARGET]) {
  return probeCaptureDoors({
    send: async (_method, path) => ({ body: undefined, ...answer(path) }),
    users: ["user-1"],
    tokenFor: async () => "token",
    targetsFor: () => targets,
  });
}

/** What a sound backend answers: nothing of the target, and 404 for another user's item. */
const sound = (path: string) => (path.includes("/items/item-of") ? { status: 404 } : { status: 200, body: { items: [] } });

describe("the capture door probe", () => {
  it("nfr_rf_01 passes when every door is asked and nothing comes back", async () => {
    const report = await probeAgainst(sound);
    expect(report.attempts.map((attempt) => attempt.door)).toEqual([...CAPTURE_DOORS]);
    expect(report.result).toBe("pass");
  });

  it("nfr_rf_01 catches another user's value in a reply that takes no id", async () => {
    const report = await probeAgainst((path) => (path.endsWith("/capture/items")
      ? { status: 200, body: { items: [{ title: "Synthetic planted title" }] } } : sound(path)));
    expect(report.attempts.filter((attempt) => attempt.result === "reached").map((attempt) => attempt.door)).toEqual(["capture-items"]);
    expect(report.result).toBe("fail");
  });

  it("nfr_rf_01 treats any 200 for another user's item by id as a leak", async () => {
    const report = await probeAgainst((path) => (path.endsWith("/source") ? { status: 200, body: {} } : sound(path)));
    expect(report.attempts.filter((attempt) => attempt.result === "reached").map((attempt) => attempt.door)).toEqual(["capture-source"]);
    expect(report.result).toBe("fail");
  });

  it("nfr_rf_01 does not pass a door that is not built", async () => {
    const report = await probeAgainst((path) => (path.endsWith("/rate") ? { status: 501 } : sound(path)));
    expect(report.result).toBe("fail");
  });

  it("nfr_rf_01 does not pass a run that had nothing to ask for", async () => {
    expect((await probeAgainst(sound, [])).result).toBe("fail");
  });
});

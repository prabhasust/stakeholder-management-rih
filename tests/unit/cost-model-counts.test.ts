// T066 FR-024 NFR-LIC-02 NFR-LIC-03: the cost model names its owner and both postures, and its resource counts follow the plan's table.
// The counts of the compiled templates are compared in sandbox check S-01 and by `npm run test:infra` when the Bicep CLI is present;
// this test compares the cost model with the plan's own counting rule, applied to the proposed UST profile.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JsonObject } from "../fixtures/f011/build-profile";

const COST_MODEL = readFileSync("specs/011-azure-hosting-as-code/cost-model.md", "utf8");
const proposed = JSON.parse(readFileSync("infra/profiles/ust-internal.proposed.profile.json", "utf8")) as JsonObject;

/** Plan "Private DNS zones and private endpoints, by kind", for a UST environment or the hub. */
function countsFor(posture: string, isHub: boolean): { zones: number; endpoints: number } {
  if (isHub) return posture === "private" ? { zones: 2, endpoints: 2 } : { zones: 0, endpoints: 0 };
  return posture === "private" ? { zones: 4, endpoints: 4 } : { zones: 3, endpoints: 2 };
}

function total(postureOf: (posture: string) => string) {
  const environments = (proposed.environments as JsonObject[]).map((environment) => countsFor(postureOf(environment.networkPosture as string), false));
  const hub = countsFor(postureOf((proposed.mockHub as JsonObject).networkPosture as string), true);
  return [...environments, hub].reduce((sum, item) => ({ zones: sum.zones + item.zones, endpoints: sum.endpoints + item.endpoints }), { zones: 0, endpoints: 0 });
}

describe("T066 FR-024 the cost model and the plan's counts agree", () => {
  it("names the cost owner and shows both postures", () => {
    expect(COST_MODEL).toMatch(/cost owner/i);
    expect(COST_MODEL).toContain("service-restricted");
    expect(COST_MODEL).toContain("*private*");
  });

  it("states 9 zones and 6 private endpoints for the proposed profile, as the plan's rule gives", () => {
    expect(total((posture) => posture)).toEqual({ zones: 9, endpoints: 6 });
    expect(COST_MODEL).toContain("9 zones");
    expect(COST_MODEL).toMatch(/6 \(UST \*service-restricted\*/);
  });

  it("states 14 zones and 14 private endpoints when every environment and the hub are private", () => {
    expect(total(() => "private")).toEqual({ zones: 14, endpoints: 14 });
    expect(COST_MODEL).toMatch(/14 in all/);
  });

  it("counts four of each kind of resource set: three environments and one hub", () => {
    expect((proposed.environments as JsonObject[]).length + 1).toBe(4);
    expect(COST_MODEL).toContain("4 vaults");
    expect(COST_MODEL).toContain("4 registries");
  });
});

// F-045 T075 (FR-010, ADR-F045-04, DEC-F045-24; contracts/policy-watch-ports.md section 3): which CON-16 credentials a receipt read tries.
// In the started system there is exactly one, so one receipt costs one call. While an engine run is active, its SYS-023 grant follows, one per run.
import { describe, expect, it } from "vitest";
import { FeedsRunSelector } from "../../../scripts/local-system/feeds-run-selector";
import type { RunGrant } from "../../../services/background/src/domain/job";

const grant = (systemId: string, credential: string): RunGrant => ({ systemId, credential } as RunGrant);
const valuesOf = async (selector: FeedsRunSelector) => Promise.all(selector.portalCredentials().map((get) => get()));
const started = { mode: "simulated", startedSystemCredential: async () => "feeds-started", startedSystemPortalCredential: async () => "portal-started" };

describe("T075 portalCredentials (fr_010)", () => {
  it("fr_010 in the started system there is exactly one credential: the started system's portal run", async () => {
    expect(await valuesOf(new FeedsRunSelector(started))).toEqual(["portal-started"]);
    expect(await valuesOf(new FeedsRunSelector({ ...started, activeEngineRunGrants: () => [] }))).toEqual(["portal-started"]);
  });

  it("fr_010 while an engine run is active its SYS-023 grants follow in order, and a grant for another system is never used", async () => {
    const selector = new FeedsRunSelector({
      ...started, activeEngineRunGrants: () => [grant("SYS-013", "feeds-engine"), grant("SYS-023", "portal-engine-1"), grant("SYS-023", "portal-engine-2")],
    });
    expect(await valuesOf(selector)).toEqual(["portal-started", "portal-engine-1", "portal-engine-2"]);
  });

  it("fr_010 the grants are read at each call, so an engine run that has ended is no longer tried", async () => {
    let active: RunGrant[] = [grant("SYS-023", "portal-engine")];
    const selector = new FeedsRunSelector({ ...started, activeEngineRunGrants: () => active });
    expect(selector.portalCredentials()).toHaveLength(2);
    active = [];
    expect(selector.portalCredentials()).toHaveLength(1);
  });

  it("nfr_001 with no started-system portal run there is no credential at all, so nothing is read", () => {
    expect(new FeedsRunSelector({ mode: "simulated", startedSystemCredential: async () => "feeds-started" }).portalCredentials()).toEqual([]);
  });

  it("nfr_001 the selector is built in simulated mode only", () => {
    expect(() => new FeedsRunSelector({ ...started, mode: "sandbox" })).toThrow(/simulated mode only/);
  });
});

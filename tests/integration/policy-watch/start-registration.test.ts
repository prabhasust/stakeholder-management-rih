// F-045 T094 (T-START-01, the registration half; FR-016, NFR-INT-07, NFR-INT-09, SIM-MCK-14): the background service of the simulated start registers the policy watch read, with its
// `tick` trigger `policy-watch-read`, when the repository's real Catalogue lists the watch read; with a Catalogue that lacks the listing it reports the job as not registered
// and makes no trigger, and nothing else changes. This runs the real `startSimulatedBackground` over the harness's mocks. The half that needs the whole system
// (the seven doors answering, the served-contracts list) is `tests/system/policy-watch-start.test.ts`, which a person's GEN-035 review record unblocks.
import { readFileSync } from "node:fs";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { createCatalogueActsAs } from "../../../services/background/src/adapters/catalogue-acts-as";
import { JobTriggerRegistry } from "../../../mocks/scenario-engine/target-map";
import { startSimulatedBackground } from "../../../scripts/start-background-simulated";
import type { SimulatedBackground } from "../../../scripts/start-background-simulated";
import type { SimulatedPolicyWatch } from "../../../scripts/simulated-policy-watch";
import { READY_SETTINGS, startJobBench, type JobBench } from "../../helpers/policy-watch-job";

const WITHOUT_LISTING = "tests/fixtures/policy-watch/catalogue-without-watch-read.yaml";

const started: SimulatedBackground[] = [];
let bench: JobBench | undefined;
afterEach(async () => {
  for (const one of started.splice(0)) await one.service.halt();
});
afterAll(async () => { await bench?.close(); });

async function startWith(actsAs?: Parameters<typeof startSimulatedBackground>[0] extends infer O ? NonNullable<O> extends { actsAs?: infer A } ? A : never : never) {
  bench ??= await startJobBench();
  const { feeds, store, harness } = bench;
  const services: SimulatedPolicyWatch = {
    feeds: () => feeds, watchStore: store, watchContext: () => harness.policyWatchContext(), settings: async () => READY_SETTINGS, clock: () => harness.now(),
  };
  const triggers = new JobTriggerRegistry();
  const background = await startSimulatedBackground({ port: 0, policyWatch: { services, triggers, clock: { moveTo: () => undefined } }, actsAs });
  started.push(background);
  return { background, triggers };
}

describe("T-START-01 the background service registers the watch read only while the Catalogue lists it (fr_016)", () => {
  it("fr_016 the repository's Catalogue lists the watch read: the job is registered and `tick policy-watch-read` has a trigger", async () => {
    const { background, triggers } = await startWith();
    expect(background.policyWatch).toBe("registered");
    expect(background.service.runner.getJob("policy-watch-read")).toBeDefined();
    expect(triggers.has("policy-watch-read")).toBe(true);
  }, 60_000);

  it("fr_016 a Catalogue without the listing: the job is reported as not registered, and no trigger is made", async () => {
    expect(readFileSync(WITHOUT_LISTING, "utf8")).not.toMatch(/policy watch read/i);
    const { background, triggers } = await startWith(createCatalogueActsAs(WITHOUT_LISTING));
    expect(background.policyWatch).toBe("not-registered");
    expect(background.service.runner.getJob("policy-watch-read")).toBeUndefined();
    expect(triggers.has("policy-watch-read")).toBe(false);
  }, 60_000);

  it("fr_016 with no policy watch given at all, the start reports it as not configured", async () => {
    const background = await startSimulatedBackground({ port: 0 });
    started.push(background);
    expect(background.policyWatch).toBe("not-configured");
  }, 60_000);
});

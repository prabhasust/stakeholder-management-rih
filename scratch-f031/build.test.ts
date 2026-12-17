// Throwaway: builds the pack and shows the real error, if any.
import { it } from "vitest";
import { buildLocalPack } from "../data/synthetic/generate-pack";

it("builds", () => {
  try {
    buildLocalPack({ fixedSeed: "2026-12-01", configPath: "data/synthetic/config/pack.json", suppliedList: undefined, directory: { logPath: "data/synthetic/directory/generation-log.json" } } as never);
  } catch (error) {
    console.log("BUILD ERROR", error instanceof Error ? error.stack : error);
    throw error;
  }
});

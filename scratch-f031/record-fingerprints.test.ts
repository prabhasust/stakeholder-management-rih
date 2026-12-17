// Throwaway: re-records tests/fixtures/messaging-seed/seeds-before.json from the current seeds, as each feature did when it merged.
import { writeFileSync } from "node:fs";
import { it } from "vitest";
import { currentSeedState } from "../tests/helpers/seed-fingerprints";

it("re-records", () => {
  writeFileSync("tests/fixtures/messaging-seed/seeds-before.json", `${JSON.stringify(currentSeedState(), null, 2)}\n`, "utf8");
});

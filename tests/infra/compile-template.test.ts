// The template suites get templates that are compiled before their tests start. Starting the Bicep compiler takes seconds
// on a busy machine, so a test that waited for it could run out of time with nothing wrong in the template.
// Needs the pinned Bicep CLI; without it this suite is skipped and reported `not run`.
import { describe, expect, it } from "vitest";
import { bicepReady, isCompiled } from "./compile-template";

describe.skipIf(!bicepReady)("the entry templates are compiled before any test starts", () => {
  it.each(["infra/environment.bicep", "infra/mock-hub.bicep"])("%s is ready without a test asking for it", (entry) => {
    expect(isCompiled(entry)).toBe(true);
  });
});

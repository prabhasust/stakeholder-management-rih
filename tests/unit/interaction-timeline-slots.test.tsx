// F-016 (FR-008, CR-F016-03 part A; found by the T036 browser run): the interaction feature fills the timeline slot of
// BOTH register record pages. Without the organisation's, the organisation page shows no history at all.
import { afterEach, describe, expect, it } from "vitest";
import { registerInteractionPages } from "../../apps/web/src/features/interactions/interaction-registrations";
import { recordPageSlotsOf } from "../../apps/web/src/shared/records/record-page-slots";

let remove: (() => void) | undefined;
afterEach(() => remove?.());

describe("the timeline column of the register record pages", () => {
  it("fr_008 is filled for a person and for an organisation, and emptied again", () => {
    remove = registerInteractionPages();
    expect(recordPageSlotsOf("person").timeline).toBeDefined();
    expect(recordPageSlotsOf("organisation").timeline).toBeDefined();
    remove?.();
    expect(recordPageSlotsOf("person").timeline).toBeUndefined();
    expect(recordPageSlotsOf("organisation").timeline).toBeUndefined();
  });
});

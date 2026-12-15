// T024 (FR-021, I-INV-1): the confirm rule on its own, over the links of an interaction.
import { describe, expect, it } from "vitest";
import { confirmRuleBroken } from "../../services/bff/src/interactions/confirm-rules";

const staff = { role: "r-client", internalPerson: true };
const outsider = { role: "r-policy", internalPerson: false };

describe("the confirm rule", () => {
  it("fr_021 holds for one internal and one external person, each with a role", () => {
    expect(confirmRuleBroken([staff, outsider], false)).toBeUndefined();
  });

  it("fr_021 is broken by a link with no role, whichever the person", () => {
    expect(confirmRuleBroken([staff, { role: null, internalPerson: false }], false)).toBe("confirm_rule_role_missing");
    expect(confirmRuleBroken([{ role: null, internalPerson: true }, outsider], false)).toBe("confirm_rule_role_missing");
  });

  it("fr_021 is broken by no internal person, even when the type is internal only", () => {
    expect(confirmRuleBroken([outsider], false)).toBe("confirm_rule_no_internal");
    expect(confirmRuleBroken([outsider], true)).toBe("confirm_rule_no_internal");
    expect(confirmRuleBroken([], true)).toBe("confirm_rule_no_internal");
  });

  it("fr_021 needs an external person unless the type is internal only", () => {
    expect(confirmRuleBroken([staff], false)).toBe("confirm_rule_no_external");
    expect(confirmRuleBroken([staff], true)).toBeUndefined();
  });
});

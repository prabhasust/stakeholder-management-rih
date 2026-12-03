// F-010 FR-030, G2 note 2, threat T-02: the refused-page text names the role or roles, and nothing about the address.
import { describe, expect, it } from "vitest";
import { refusedMessage } from "../../../apps/web/src/shared/shell/refused-message";

describe("refusedMessage", () => {
  it("names the one role by its FS §2.2 label", () => {
    expect(refusedMessage(["hub_administrator"])).toBe(
      "You can't open this page with your current access. It needs the role SRIH Hub Administrator. Ask your hub administrator.",
    );
  });

  it("names two roles with 'or'", () => {
    expect(refusedMessage(["se_lead", "data_steward"])).toBe(
      "You can't open this page with your current access. It needs one of these roles: SRIH S&E Lead or SRIH Data Steward. Ask your hub administrator.",
    );
  });

  it("names several roles as 'X, Y or Z'", () => {
    expect(refusedMessage(["engager", "relationship_owner", "se_lead"])).toBe(
      "You can't open this page with your current access. It needs one of these roles: SRIH Engager, SRIH Relationship Owner or SRIH S&E Lead. Ask your hub administrator.",
    );
  });

  it("is the same text every time for the same roles", () => {
    expect(refusedMessage(["engager", "se_lead"])).toBe(refusedMessage(["engager", "se_lead"]));
  });
});

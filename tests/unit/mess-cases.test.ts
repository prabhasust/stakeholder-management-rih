// Working-friction and solved-problem tests for FR-015 and FR-016.
import { describe, expect, it } from "vitest";
import { createMessCases } from "../../data/synthetic/mess-cases";

describe("FR-015 working-friction cases", () => {
  it("includes the four traceable solved-problem cases", () => {
    expect(createMessCases().map((item) => item.tag)).toEqual([
      "mixed_messages",
      "missed_promise",
      "role_confusion",
      "key_person_loss",
    ]);
  });
});

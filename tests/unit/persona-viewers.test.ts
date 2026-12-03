// Access copy by permitted viewers for FR-033, FR-036, SIM-MCK-16, SYN-SEED-02 and US3-5 (TS-AUD-02).
import { describe, expect, it } from "vitest";
import { filterByPermittedViewers } from "../../mocks/shared/persona";

describe("F-008 permitted viewers", () => {
  const items = [
    { itemId: "A", permittedViewers: ["MOCK-TEST-PERSONA"] },
    { itemId: "B", permittedViewers: ["MOCK-READONLY-PERSONA"] },
    { itemId: "C", permittedViewers: ["MOCK-TEST-PERSONA", "MOCK-READONLY-PERSONA"] },
  ];

  it("SIM-MCK-16: an item is returned to a persona in its permittedViewers and not to one outside it", () => {
    expect(filterByPermittedViewers(items, "MOCK-TEST-PERSONA").map((item) => item.itemId)).toEqual(["A", "C"]);
    expect(filterByPermittedViewers(items, "MOCK-READONLY-PERSONA").map((item) => item.itemId)).toEqual(["B", "C"]);
  });

  it("SYN-SEED-02: items that carry no sensitivity `synthetic` are still filtered by viewers", () => {
    const result = filterByPermittedViewers([{ itemId: "D", sensitivity: "restricted", permittedViewers: ["MOCK-TEST-PERSONA"] }], "MOCK-TEST-PERSONA");

    expect(result).toHaveLength(1);
  });

  it("FR-036: an item with no permittedViewers is shown to nobody", () => {
    expect(filterByPermittedViewers([{ itemId: "E" }, { itemId: "F", permittedViewers: [] }], "MOCK-TEST-PERSONA")).toEqual([]);
  });
});

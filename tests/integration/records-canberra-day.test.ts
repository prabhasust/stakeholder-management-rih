// F-021 pr feedback #3: the records mock moves the pack by the Canberra day, as `canberraDateOf` does, so a due date
// agrees with the doors at every hour of the UTC day (not only before about 13:00 UTC).
import { describe, expect, it } from "vitest";
import { createRecordStoreMock } from "../../mocks/record-store/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { loadRecordsSeed } from "../support/records-fixtures";

function dueDateAt(simulationNow: Date): string {
  const mock = createRecordStoreMock({ manager: new MockRunManager() });
  const run = mock.createRun("SEED-USER-004", simulationNow);
  const seeded = loadRecordsSeed().records.find((record) => typeof record.mockSeedForm.srih_duedate === "string")!;
  const id = seeded.mockSeedForm.srih_commitmentid as string;
  return mock.readRow(run.runId, "srih_commitments", id)!.srih_duedate as string;
}

describe("the records mock shifts the pack by the Canberra day", () => {
  it("gives the same due date at 22:00 UTC (09:00 next day in Canberra) as at 02:00 UTC that next day", () => {
    expect(dueDateAt(new Date("2027-02-01T22:00:00.000Z"))).toBe(dueDateAt(new Date("2027-02-02T02:00:00.000Z")));
  });

  it("moves a day later once Canberra midnight has passed", () => {
    const before = dueDateAt(new Date("2027-02-01T02:00:00.000Z")); // 13:00 on 1 Feb in Canberra
    const after = dueDateAt(new Date("2027-02-01T22:00:00.000Z")); // 09:00 on 2 Feb in Canberra
    expect(Date.parse(after) - Date.parse(before)).toBe(24 * 60 * 60 * 1000);
  });
});

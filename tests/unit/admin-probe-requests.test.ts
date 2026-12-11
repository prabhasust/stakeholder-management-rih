// F-034 T001 (FR-008, FR-032, DEC-F034-23): how the access probe asks the reference-values door.
// `includeRetired=true` needs the `configuration` edit right (D-13), so a probe user without it would get 403 for a
// reason that is not a leak. The probe therefore asks without it. The sender is a stand-in: this is about the probe.
import { describe, expect, it } from "vitest";
import { probeRecordDoors, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";

const PERSON: RecordDoorTarget = { table: "person", id: "person-x", phrases: ["person-x"], searchTerm: "X", nameField: "fullName" };

describe("the probe's reference-values door (DEC-F034-23)", () => {
  it("fr_008 asks the category list with a page size and without includeRetired", async () => {
    const asked: string[] = [];
    await probeRecordDoors({
      users: ["a-user"], tokenFor: async () => "token", targetsFor: () => [PERSON],
      send: async (_method, path) => { asked.push(path); return { status: 404, body: {} }; },
    });
    const referenceAsks = asked.filter((path) => path.includes("/register/reference-values/"));
    expect(referenceAsks).toContain("/api/v1/register/reference-values/category?pageSize=100");
    // The rule is for the category list every probe user asks. The admin-reference-retired door (T038) asks retired
    // role values on purpose, for an administrator with the configuration right, so it is not part of this check.
    const categoryAsks = referenceAsks.filter((path) => path.includes("/reference-values/category"));
    expect(categoryAsks.some((path) => path.includes("includeRetired"))).toBe(false);
  });
});

// F-016 T050 (FR-011, FR-029, SC-001): how the access probe asks the two doors that take an interaction's id,
// `getInteraction` and `getInteractionSource`. They are asked for hidden interactions only (a person's id would be a 404
// whatever the ring fence did), any 200 from them is a leak, and a run with no hidden interaction is not a pass.
// The sender is a stand-in: this is about the probe, not about the backend.
import { describe, expect, it } from "vitest";
import { probeRecordDoors, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";

const PERSON: RecordDoorTarget = { table: "person", id: "person-hidden", phrases: ["person-hidden"], searchTerm: "Hidden", nameField: "fullName" };
const INTERACTION: RecordDoorTarget = { table: "interaction", id: "interaction-hidden", phrases: ["interaction-hidden"], searchTerm: "Hidden", nameField: "subject" };

const BY_ID = /^\/api\/v1\/interactions\/(?!removed|source-documents|types)([^/?]+)(\/source)?$/;

async function probeWith(targets: RecordDoorTarget[], statusOfSource = 404) {
  const asked: string[] = [];
  const report = await probeRecordDoors({
    users: ["a-user"], tokenFor: async () => "token", targetsFor: () => targets,
    send: async (_method, path) => {
      asked.push(path);
      return { status: path.endsWith("/source") ? statusOfSource : 404, body: {} };
    },
  });
  return { report, byId: asked.flatMap((path) => (BY_ID.test(path) ? [path] : [])) };
}

describe("the probe's two doors by interaction id (FR-011, SC-001)", () => {
  it("fr_011 asks getInteraction and getInteractionSource for hidden interactions, never for another kind of id", async () => {
    const { report, byId } = await probeWith([PERSON, INTERACTION]);
    expect(byId).toEqual(["/api/v1/interactions/interaction-hidden", "/api/v1/interactions/interaction-hidden/source"]);
    expect(report.result).toBe("pass");
  });

  it("fr_011 a 200 from the source of a hidden interaction is a leak, though the reply names nothing", async () => {
    const { report } = await probeWith([INTERACTION], 200);
    expect(report.attempts.filter((attempt) => attempt.result === "reached").map((attempt) => attempt.door)).toEqual(["getInteractionSource"]);
    expect(report.result).toBe("fail");
  });

  it("fr_029 a plan with no hidden interaction leaves both doors untested, so the run fails", async () => {
    const { report, byId } = await probeWith([PERSON]);
    expect(byId).toEqual([]);
    expect(report.result).toBe("fail");
  });
});

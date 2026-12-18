// F-034 DEC-F034-COORD-10 (FR-026, decision in review/pr-feedback-1.md: the interaction type rows are the one source of
// truth; CR-03): a type that its reference row retires is refused by the create door with 400 naming `type`
// (retired_value), whatever F-016's setting `interaction.types` says. Before this, the door read the setting alone,
// let the type through, and the record store's refusal came back as 503.
// The case makes the two disagree on purpose: the pack's `fax` row is retired, and the setting row is changed in the
// mock (no door, no rule) to say `fax` is active. `reset()` puts the setting back.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { creators, interactionWrites, newInteractionBody } from "../support/interaction-writes";
import { seedTable } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const SETTINGS = "srih_settings";

/** The seeded setting row `interaction.types`, with `fax` marked active in its value. */
function settingWithFaxActive(): { id: string; value: string } {
  const setting = seedTable(SETTINGS).find((row) => row.row.srih_key === "interaction.types");
  if (setting === undefined) throw new Error("The seed holds no interaction.types setting.");
  const types = JSON.parse(String(setting.row.srih_value)) as Array<{ code: string; active: boolean }>;
  return { id: String(setting.row.srih_settingid), value: JSON.stringify(types.map((type) => (type.code === "fax" ? { ...type, active: true } : type))) };
}

describe("FR-026 a type retired in its reference row is refused on a new interaction", () => {
  it("fr_026 the pack's fax row is retired", () => {
    const fax = seedTable("srih_interactiontypes").find((row) => row.row.srih_code === "fax");
    expect(fax?.row.srih_active).toBe(false);
  });

  it("fr_026 a fax interaction is 400 naming type when the setting says fax is active, and nothing is stored", async () => {
    const setting = settingWithFaxActive();
    system.records.changeRow(SETTINGS, setting.id, { srih_value: setting.value });
    try {
      const user = creators()[0];
      const before = system.records.readRows("srih_interactions").length;
      const reply = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user, { type: "fax" }));
      expect([reply.status, reply.body.field], reply.text).toEqual([400, "type"]);
      expect(reply.body.type).toBe("urn:srih:problem:bad_request");
      expect(system.records.readRows("srih_interactions")).toHaveLength(before);
    } finally {
      system.records.reset();
    }
  }, 60_000);
});

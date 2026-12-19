// F-031 T073 (TS-22; FR-017, NFR-DAT-01; CR-F031-06): `confirmedOn` is set by every path that confirms an interaction, in the same write
// that sets the status, and never changes afterwards. A user's own write that names it is refused. A static check finds any source file
// that writes `status: "confirmed"` for an interaction without also writing `confirmedOn`.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { roleLensKey } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionWrites, storedInteraction, versionSeenBy } from "../support/interaction-writes";
import { userOfProfile } from "../support/role-lens-doors";
import { changeAiSettings, interactionIdOfCase } from "../support/role-lens-drafts";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const readyDraft = () => {
  const entry = roleLensKey().entries.find((one) => one.caseKey === "RL-DRAFT-SUGGEST-READY")!;
  return { id: interactionIdOfCase(entry.caseKey), user: userOfProfile(entry.user) };
};

describe("TS-22 confirm sets confirmedOn once (FR-017, NFR-DAT-01)", () => {
  it("nfr_dat_01 confirming a draft sets confirmedOn with the status; a later edit leaves it as it was", async () => {
    await changeAiSettings(system, { aiSwitch: "off" });
    const { id, user } = readyDraft();
    const token = await system.tokenFor(user);
    expect(storedInteraction(system, id)?.confirmedOn, "a draft has no confirmedOn").toBeUndefined();

    const before = Date.now();
    const confirmed = await interactionWrites.confirm(system, token, id, { version: await versionSeenBy(system, user, id) });
    expect(confirmed.status, confirmed.text).toBe(200);
    const stored = storedInteraction(system, id);
    expect(stored?.status).toBe("confirmed");
    const confirmedOn = String(stored?.confirmedOn);
    expect(Date.parse(confirmedOn), "a moment, set now").toBeGreaterThanOrEqual(before - 1000);

    const edited = await interactionWrites.update(system, token, id, { subject: "Edited after confirming" }, { version: await versionSeenBy(system, user, id) });
    expect(edited.status, edited.text).toBe(200);
    expect(storedInteraction(system, id)?.confirmedOn, "an edit does not move it").toBe(confirmedOn);
  }, 120_000);

  it("nfr_dat_01 a user's write that names confirmedOn is refused and nothing changes", async () => {
    const { id, user } = readyDraft();
    const token = await system.tokenFor(user);
    const before = storedInteraction(system, id)?.confirmedOn;
    const reply = await interactionWrites.update(system, token, id, { confirmedOn: "2020-01-01T00:00:00.000Z" }, { version: await versionSeenBy(system, user, id) });
    expect(reply.status, reply.text).toBe(400);
    expect(storedInteraction(system, id)?.confirmedOn).toBe(before);
  }, 60_000);
});

/** Files that write `status: "confirmed"` for something that is not an interaction (a capture item, a knowledge session, a filter). */
const NOT_AN_INTERACTION_WRITE = [
  "capture/confirm-capture.ts", "capture/item-review.ts", "capture/already-recorded.ts", "capture/ai/follow-ups.ts", "knowledge/decide.ts",
  "admin/usage-report.ts", "interactions/removal.ts", "data-quality/stale-readings.ts",
];

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith(".ts") ? [path] : [];
  });
}

describe("TS-22 no write confirms an interaction without confirmedOn (static)", () => {
  it("nfr_dat_01 every source file that writes status confirmed for an interaction also writes confirmedOn", () => {
    const offenders = sourceFiles("services/bff/src")
      .filter((path) => !NOT_AN_INTERACTION_WRITE.some((allowed) => path.endsWith(allowed)))
      .filter((path) => /status:\s*"confirmed"/.test(readFileSync(path, "utf8")))
      .filter((path) => !readFileSync(path, "utf8").includes("confirmedOn"));
    expect(offenders).toEqual([]);
  });
});

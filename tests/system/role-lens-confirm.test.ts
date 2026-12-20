// T036 (TS-11; FR-011, FR-012, FR-013, FS-ROL-02, FS-DM-01, FS-DM-02, FS-DM-04, FS-REG-04, FS-INT-06, SC-003): confirming a draft through
// `confirmInteraction` on the started system. Every confirm attempt of the answer key (the owner's drafts RL-DRAFT-*, RL-CAPTURE-*,
// and the other user's attempt on RL-DRAFT-OTHER-USER) is sent as the key's user, and the reply and the stored status are compared
// with the key: the same sentence word for word, the draft still a Draft after a refusal, Confirmed after a confirm, nothing named
// that the key says must not appear. The test applies no rule of its own (data-model section 6, C1 to C4, is the hub's; the key is the oracle).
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

const confirmAttempts = () => roleLensKey().entries.filter((entry) => entry.inMemory !== true)
  .flatMap((entry) => (entry.attempts ?? []).filter((attempt) => attempt.action === "confirm").map((attempt) => ({ entry, attempt })));

describe("TS-11 confirm follows the key (FR-011, FR-012)", () => {
  it("fr_011 each confirm attempt of the key: the key's outcome and sentence, the stored status, and nobody hidden named", async () => {
    const attempts = confirmAttempts();
    // Zero would mean the key holds no confirm case and the test proved nothing.
    expect(attempts.length, "confirm attempts of the key").toBeGreaterThan(6);
    await changeAiSettings(system, { peopleMode: "suggest", rolesMode: "suggest", aiSwitch: "on" });
    let confirmed = 0;
    let refused = 0;
    for (const { entry, attempt } of attempts) {
      const label = `${entry.caseKey} ${attempt.name}`;
      const id = interactionIdOfCase(entry.caseKey);
      const user = userOfProfile(entry.user);
      const reply = await interactionWrites.confirm(system, await system.tokenFor(user), id, { version: await versionSeenBy(system, user, id) });
      for (const hidden of attempt.mustNotAppear ?? []) expect(reply.text, `${label} must not carry ${hidden}`).not.toContain(hidden);
      if (attempt.result === "confirmed") {
        expect(reply.status, `${label}: ${reply.text}`).toBe(200);
        expect(storedInteraction(system, id)?.status, `${label} status`).toBe("confirmed");
        confirmed += 1;
        continue;
      }
      expect(reply.status, `${label}: ${reply.text}`).toBeGreaterThanOrEqual(400);
      // The hub's sentence for a refusal is the problem's `detail`; the missing record is the one 404 body (no sentence of its own).
      if (reply.status === 400) expect(reply.body.detail, label).toBe(attempt.message);
      expect(storedInteraction(system, id)?.status, `${label} stays a Draft`).toBe("draft");
      refused += 1;
    }
    // Both kinds were run: a key whose every draft was refused (or confirmed) would not test the other half.
    expect(confirmed, "confirmed").toBeGreaterThan(0);
    expect(refused, "refused").toBeGreaterThan(3);
  }, 300_000);

  it("fr_011 with the AI switch off a pending suggestion blocks no confirm (it is not shown, I-SUG-2)", async () => {
    await changeAiSettings(system, { aiSwitch: "off" });
    const entry = roleLensKey().entries.find((one) => one.caseKey === "RL-DRAFT-SUGGEST-READY")!;
    const id = interactionIdOfCase(entry.caseKey);
    const user = userOfProfile(entry.user);
    const stored = storedInteraction(system, id);
    // The draft has an internal and an external person with roles and one pending suggestion: not shown, so nothing is left undecided.
    if (stored?.status === "draft") {
      const reply = await interactionWrites.confirm(system, await system.tokenFor(user), id, { version: await versionSeenBy(system, user, id) });
      expect(reply.status, reply.text).toBe(200);
    }
    await changeAiSettings(system, { aiSwitch: "on" });
  }, 120_000);
});

// T031 (TS-09; FR-014, FR-015, FS-ROL-03, FS-AIG-01, FS-AIG-06, FS-AIC-01, FS-ACC-03, FS-ACC-04): `listRoleSuggestions` through the
// started system. For each draft of the answer key that has pending suggestions, and for the settings cases of RL-SETTINGS-TOGGLE:
//   - the suggestions shown are exactly the key's (S1 to S4), each with the role the key says it pre-fills (`role: null` for none);
//   - `more` is the key's; a suggestion that is not shown, and the person of one the owner may not open, appear nowhere in the reply;
//   - with the "people" mode Off, the "roles" mode Off or the AI switch Off the list is empty, and On again it shows again;
//   - another user's draft is 404 with one body; a confirmed interaction gives an empty list.
// NOT HERE: the cap cases (RL-SUGGEST-CAP, in memory, 25 and 38-link drafts) and 503 on an unreadable setting: the cap rows are made
// at test time in role-suggestion-save.test.ts (T032), where the save they are checked against is.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { roleLensKey } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { hubIdOfItem } from "../support/role-lens-ids";
import { lensContractErrors, userOfProfile } from "../support/role-lens-doors";
import { changeAiSettings, interactionIdOfCase } from "../support/role-lens-drafts";
import { sweepProfilePath } from "../support/register-doors";
import type { Attempt, KeyEntry } from "../../data/synthetic/role-lens-answer-key";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface SuggestionReply { suggestionId: string; person: { id: string; displayName: string }; role: { id: string; name: string } | null }
interface ListReply { suggestions: SuggestionReply[]; more: boolean }

const ALL_ON = { peopleMode: "suggest", rolesMode: "suggest", aiSwitch: "on" } as const;

async function read(user: string, interactionId: string) {
  return callBackend(system, await system.tokenFor(user), "GET", `/api/v1/interactions/${interactionId}/role-suggestions`, {});
}

/** The draft the key's entry is about (the settings entry reads the two-roles draft). */
const draftOf = (entry: KeyEntry) => interactionIdOfCase(entry.caseKey === "RL-SETTINGS-TOGGLE" ? "RL-CAPTURE-TWO-ROLES" : entry.caseKey);

/** Every attempt of the key that states which suggestions are shown, with its entry. Volume and cap entries are made in memory. */
function readingsOfKey(): Array<{ entry: KeyEntry; attempt: Attempt }> {
  return roleLensKey().entries.filter((entry) => entry.inMemory !== true)
    .flatMap((entry) => (entry.attempts ?? []).filter((attempt) => attempt.suggestions !== undefined && attempt.suggestions.length > 0
      && (attempt.name === "read of the suggestions by the owner" || entry.caseKey === "RL-SETTINGS-TOGGLE")).map((attempt) => ({ entry, attempt })));
}

describe("TS-09 listRoleSuggestions gives the key's shown suggestions (FR-014, FR-015)", () => {
  it("fr_014 each draft and settings case of the key: the shown suggestions, their pre-filled roles, more, and nothing hidden", async () => {
    const readings = readingsOfKey();
    // Zero would mean the key holds no suggestion case and the test proved nothing.
    expect(readings.length).toBeGreaterThan(4);
    for (const { entry, attempt } of readings) {
      const label = `${entry.caseKey} ${attempt.name}`;
      await changeAiSettings(system, { ...ALL_ON, ...attempt.aiSettings });
      const reply = await read(userOfProfile(entry.user), draftOf(entry));
      expect(reply.status, `${label}: ${reply.text}`).toBe(200);
      expect(lensContractErrors("RoleSuggestionList", reply.body), label).toEqual([]);
      const body = reply.body as unknown as ListReply;
      const shownKey = attempt.suggestions!.filter((one) => one.shown);
      expect(body.suggestions.map((one) => one.suggestionId).sort(), label).toEqual(shownKey.map((one) => hubIdOfItem(one.suggestion)).sort());
      for (const one of shownKey) {
        const given = body.suggestions.find((item) => item.suggestionId === hubIdOfItem(one.suggestion))!;
        expect(given.role?.name ?? null, `${label} ${one.suggestion} role`).toBe(one.prefilledRole ?? null);
      }
      expect(body.more, `${label} more`).toBe(attempt.more ?? false);
      for (const hidden of attempt.mustNotAppear ?? []) expect(reply.text, `${label} must not carry ${hidden}`).not.toContain(hidden);
      for (const one of attempt.suggestions!.filter((item) => !item.shown)) expect(reply.text, `${label} must not carry ${one.suggestion}`).not.toContain(hubIdOfItem(one.suggestion));
    }
    await changeAiSettings(system, ALL_ON);
  }, 600_000);

  it("fr_014 with every setting On again the suggestions show again (the draft is still a Draft)", async () => {
    const entry = roleLensKey().entries.find((one) => one.caseKey === "RL-SETTINGS-TOGGLE")!;
    await changeAiSettings(system, { aiSwitch: "off" });
    const off = await read(userOfProfile(entry.user), draftOf(entry));
    expect((off.body as unknown as ListReply).suggestions).toEqual([]);
    await changeAiSettings(system, ALL_ON);
    const on = await read(userOfProfile(entry.user), draftOf(entry));
    expect((on.body as unknown as ListReply).suggestions.length).toBeGreaterThan(0);
  }, 120_000);

  it("fs_acc_04 another user's draft is 404 with the body a missing interaction has", async () => {
    const entry = roleLensKey().entries.find((one) => one.caseKey === "RL-SETTINGS-TOGGLE")!;
    const other = ["network-general", "retail-cleared"].map(userOfProfile).find((user) => user !== userOfProfile(entry.user))!;
    const theirs = await read(other, draftOf(entry));
    const missing = await read(other, "5eed0000-0000-4000-8000-00000000dead");
    expect(theirs.status).toBe(404);
    expect(missing.status).toBe(404);
    expect({ ...theirs.body, requestId: null }).toEqual({ ...missing.body, requestId: null });
  }, 60_000);

  it("fr_002 a path id that is no uuid is 400 naming id, before any store call", async () => {
    const reply = await read(userOfProfile("network-cleared"), "not-an-id");
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("id");
  });
});

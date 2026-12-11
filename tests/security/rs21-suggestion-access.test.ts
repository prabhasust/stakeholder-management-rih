// T032 (TS-16; FR-014, FS-ACC-03, FS-ACC-04, FS-AIG-04, RS-31, NFR-RF-01): a suggestion is as hidden as the person it names and the
// draft it belongs to, for every seeded user, through the started system.
//   - RL-CAPTURE-OUTCOME-HIDDEN: its suggestions are stored, and no user's reading of the interaction or of its suggestions carries the
//     hidden person's name, id or a count that includes them. `network-general` opens the interaction and gets no row, person or link.
//   - RL-CAPTURE-LINKED-HIDDEN: what the owner may not open is absent from the owner's reply; no other user reads the draft's rows.
//   - RL-DRAFT-OTHER-USER: every user but the owner gets 404 with the body a missing interaction has.
// What must not appear comes from the key's `mustNotAppear` and its not-shown suggestions; the test decides nothing itself.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { roleLensKey } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { hubIdOfItem } from "../support/role-lens-ids";
import { userOfProfile } from "../support/role-lens-doors";
import { changeAiSettings, interactionIdOfCase } from "../support/role-lens-drafts";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  await changeAiSettings(system, { peopleMode: "suggest", rolesMode: "suggest", aiSwitch: "on" });
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Every seeded user the answer key names, so a user added to the key is covered without a change here. */
const PROFILES = ["network-cleared", "network-cleared-2", "network-general", "retail-cleared", "se-lead", "data-steward"];

const entryOf = (caseKey: string) => roleLensKey().entries.find((one) => one.caseKey === caseKey && (one.attempts ?? []).length > 0)!;

async function read(profile: string, path: string) {
  return callBackend(system, await system.tokenFor(userOfProfile(profile)), "GET", path, {});
}

/** The two readings of one draft by one user: its suggestions and the interaction itself. */
async function readingsOf(profile: string, caseKey: string) {
  const id = interactionIdOfCase(caseKey);
  return { suggestions: await read(profile, `/api/v1/interactions/${id}/role-suggestions`), interaction: await read(profile, `/api/v1/interactions/${id}`) };
}

describe("TS-16 suggestions are as hidden as their person and their draft (RS-31)", () => {
  it("fs_acc_03 RL-CAPTURE-OUTCOME-HIDDEN: the rows exist, and no user's reading carries the hidden person, a link or a count that includes them", async () => {
    // The key holds two entries of this case: the owner's (reads and saves) and the general-only reader's, which is the one that hides.
    const entry = roleLensKey().entries.find((one) => one.caseKey === "RL-CAPTURE-OUTCOME-HIDDEN" && one.user === "network-general")!;
    const attempt = entry.attempts![0];
    // The rows are stored: without them the test would pass because there was nothing to hide.
    expect(attempt.suggestions!.length).toBeGreaterThan(0);
    for (const row of attempt.suggestions!) expect(system.records.readRow("srih_aisuggestions", hubIdOfItem(row.suggestion)), row.suggestion).toBeDefined();
    expect(attempt.mustNotAppear!.length).toBeGreaterThan(0);
    for (const profile of PROFILES) {
      const { suggestions, interaction } = await readingsOf(profile, entry.caseKey);
      for (const [door, reply] of [["suggestions", suggestions], ["interaction", interaction]] as const) {
        // The key's words are hidden from its reader only: a user cleared for the person may see the name.
        if (profile === entry.user) for (const hidden of attempt.mustNotAppear!) expect(reply.text, `${profile} ${door} must not carry ${hidden}`).not.toContain(hidden);
        for (const row of attempt.suggestions!) expect(reply.text, `${profile} ${door} must not carry ${row.suggestion}`).not.toContain(hubIdOfItem(row.suggestion));
      }
    }
    // The reader the key names opens the interaction and is told nothing about the suggestions.
    const general = await readingsOf(entry.user, entry.caseKey);
    expect(general.interaction.status).toBe(200);
    const asked = (general.suggestions.body as { suggestions?: unknown[] }).suggestions;
    expect(asked === undefined ? general.suggestions.status : asked.length).toSatisfy((value: number) => value === 404 || value === 0);
  }, 180_000);

  it("fs_acc_04 RL-CAPTURE-LINKED-HIDDEN: the owner's reading carries nothing the key hides, and no other user reads the draft's rows", async () => {
    const entry = entryOf("RL-CAPTURE-LINKED-HIDDEN");
    const attempt = entry.attempts!.find((one) => one.name === "read of the suggestions by the owner")!;
    expect(attempt.suggestions!.length).toBeGreaterThan(0);
    for (const profile of PROFILES) {
      const { suggestions } = await readingsOf(profile, entry.caseKey);
      for (const hidden of attempt.mustNotAppear ?? []) expect(suggestions.text, `${profile} must not carry ${hidden}`).not.toContain(hidden);
      for (const row of attempt.suggestions!.filter((one) => !one.shown)) expect(suggestions.text, `${profile} must not carry ${row.suggestion}`).not.toContain(hubIdOfItem(row.suggestion));
      if (profile !== entry.user) expect(suggestions.status, `${profile} reads another user's draft`).toBe(404);
    }
  }, 180_000);

  it("fs_acc_04 RL-DRAFT-OTHER-USER: every user but the owner gets 404 with the body a missing interaction has, on both doors", async () => {
    const entry = roleLensKey().entries.find((one) => one.caseKey === "RL-DRAFT-OTHER-USER")!;
    expect(entry.attempts![0].message).toBeTruthy();
    const id = interactionIdOfCase(entry.caseKey);
    const missing = "5eed0000-0000-4000-8000-00000000dead";
    // The key's user is a user who is NOT the owner; the owner is the one profile that reads the draft.
    const openers: string[] = [];
    for (const profile of PROFILES) {
      const mine = await read(profile, `/api/v1/interactions/${id}`);
      if (mine.status !== 404) { openers.push(profile); continue; }
      for (const suffix of ["", "/role-suggestions"]) {
        const theirs = await read(profile, `/api/v1/interactions/${id}${suffix}`);
        const none = await read(profile, `/api/v1/interactions/${missing}${suffix}`);
        expect(theirs.status, `${profile} ${suffix}`).toBe(404);
        expect({ ...theirs.body, requestId: null }, `${profile} ${suffix}`).toEqual({ ...none.body, requestId: null });
      }
    }
    expect(openers, "only the owner opens another user's draft").toHaveLength(1);
    expect(openers).not.toContain(entry.user);
  }, 180_000);
});

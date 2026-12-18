// T029 (TS-18; FR-009, FR-010, NFR-RF-01, FS-ACC-03, SC-001): the canary sweep repeated with each role chosen.
// For EVERY seeded user (not only the users the answer key names), each external role and each internal role the user is offered, and
// the people and organisations of the answer key's linked-records surfaces (LS-01 and LS-03), the lensed `listLinkedRecords` reply
// lists no record the user may not open, and carries no canary: the id of any seeded commitment, issue, risk or document the user may
// not open. (The key's own `mustNotAppear` text is checked for the key's readers in tests/system/role-lens-answer-key.test.ts.)
// The oracle for "may not open" is the seed's own scope and sensitivity read through the access model (`userMayOpen`), the same
// copy the interaction and register sweeps use. It is early warning; the probe against the real services is the proof (T030).
// Not vacuous: for each user the sweep counts the replies it read, and the lens lists records for at least one user.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { roleLensKey } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { hubIdOfItem, organisationOfPersonItem } from "../support/role-lens-ids";
import { getChoices, linkedIdsOf, listLinkedRecords, type LinkedRecordsReply } from "../support/role-lens-doors";
import { seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const RECORD_SETS = ["srih_commitments", "srih_issues", "srih_risks", "srih_documents"] as const;
interface Role { id: string; name: string }
interface Choices { internalRoles: Role[]; externalRoles: Role[] }

/** The people of the key's LS-01 surfaces, and each one's organisation (LS-03), each once. */
function subjects(): Array<{ kind: "people" | "organisations"; id: string }> {
  const items = new Set<string>();
  // The volume entries are made at test time and are not in the pack.
  for (const entry of roleLensKey().entries.filter((one) => one.inMemory !== true)) for (const surface of entry.surfaces ?? []) {
    if ((surface.surface === "LS-01" || surface.surface === "LS-03") && surface.subject) items.add(surface.subject);
  }
  return [...items].flatMap((item) => [{ kind: "people" as const, id: hubIdOfItem(item) }, { kind: "organisations" as const, id: organisationOfPersonItem(item) }])
    .filter((one, index, all) => all.findIndex((other) => other.kind === one.kind && other.id === one.id) === index);
}

describe("TS-18 the canary sweep with each role chosen, for every seeded user", () => {
  it("fr_009 no lensed reply lists a record its reader may not open, or carries a canary", async () => {
    const targets = subjects();
    expect(targets.length, "subjects of the key").toBeGreaterThan(4);
    let replies = 0;
    let listedSomething = false;
    for (const user of seededUsers()) {
      const unopenable = RECORD_SETS.flatMap((set) => seedTable(set)).filter((row) => !userMayOpen(user.hubUserId, row)).map((row) => row.id);
      const choices = await getChoices(system, user.hubUserId);
      // A user with no business view is refused the choices; there is nothing to lens, and the reads below refuse too.
      if (choices.status !== 200) { expect([403, 404], `${user.personaKey} choices: ${choices.text}`).toContain(choices.status); continue; }
      const offered = choices.body as unknown as Choices;
      const lenses = [...offered.externalRoles.map((role) => ({ externalRole: role.id })), ...offered.internalRoles.map((role) => ({ internalRole: role.id }))];
      for (const target of targets) {
        for (const lens of lenses) {
          const reply = await listLinkedRecords(system, user.hubUserId, target.kind, target.id, lens);
          // A person or organisation the user may not open is the one 404; any other answer is read.
          expect([200, 404], `${user.personaKey} ${target.kind} ${JSON.stringify(lens)}: ${reply.text}`).toContain(reply.status);
          replies += 1;
          if (reply.status === 404) continue;
          const ids = linkedIdsOf(reply.body as unknown as LinkedRecordsReply);
          listedSomething ||= ids.length > 0;
          for (const id of ids) expect(unopenable, `${user.personaKey} ${target.kind} ${JSON.stringify(lens)} lists ${id}`).not.toContain(id);
          for (const id of unopenable) expect(reply.text, `${user.personaKey} must not carry ${id}`).not.toContain(id);
        }
      }
    }
    expect(replies, "replies read").toBeGreaterThan(100);
    expect(listedSomething, "the lens listed records for someone").toBe(true);
  }, 900_000);
});

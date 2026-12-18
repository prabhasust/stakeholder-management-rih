// F-031 T083 (TS-26; FR-018, FS-DQ-06, FS-DM-01, FS-DM-03, FS-DM-05, FS-ADM-02, BRU-009): the lead's fourth section, "New interactions by role".
// Each lead's section equals the key. An interaction with two roles, or one person holding two, appears under each role. An interaction in a
// scope the lead may not open, or above their clearance, is absent in any form. A retired role shows by the name held on the link. The
// section is dated by confirmedOn. A user who does not hold the lead role gets no such section.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { StartedSystem } from "../helpers/started-system";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { recordIdOfKeyItem } from "../support/data-quality-key";
import { digestOf, digestTokenOf, keyDigests, startDigestSystem } from "../support/digest-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startDigestSystem(); }, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type Item = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a digest body
const leads = () => keyDigests().filter((one) => one.newInteractionsByRole !== undefined);
// A planted case has its own id; an earlier feature's interaction in the key (DQ-REC-INT-nnnn, F-022's since the 18 Dec merge)
// is named by its table and number.
const idOfCase = (caseId: string) => recordIdOfKeyItem(caseId);

describe("TS-26 each lead's new interactions by role equal the key (FR-018)", () => {
  it("fr_018 the groups, their role names, their retired marks and their interactions equal the key for every lead", async () => {
    expect(leads().length, "the key holds leads").toBeGreaterThanOrEqual(2);
    for (const key of leads()) {
      const reply = await digestOf(system, await digestTokenOf(system, key.user));
      expect(reply.status, reply.text).toBe(200);
      expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "WeeklyDigest", reply.body), key.user).toEqual([]);
      const shown = (reply.body.newInteractionsByRole as Item[]).map((group) => ({ roleName: group.role.name, retired: group.role.retired, interactions: group.interactions.map((item: Item) => item.record.id).sort() }));
      const expected = key.newInteractionsByRole!.map((group) => ({ roleName: group.roleName, retired: group.retired, interactions: group.interactions.map(idOfCase).sort() }));
      expect(shown, key.user).toEqual(expected);
    }
  }, 180_000);

  it("fr_018 an interaction with two roles is under both, and a retired role shows by its name", async () => {
    const lead = leads()[0];
    const { body } = await digestOf(system, await digestTokenOf(system, lead.user));
    const groups = body.newInteractionsByRole as Item[];
    const twoRoles = idOfCase("DQ-DIGEST-MEETING-TWO-ROLES");
    const inKey = leads().some((one) => one.newInteractionsByRole!.filter((group) => group.interactions.includes("DQ-DIGEST-MEETING-TWO-ROLES")).length >= 2);
    if (inKey) expect(groups.filter((group) => group.interactions.some((item: Item) => item.record.id === twoRoles)).length, "under each of its roles").toBeGreaterThanOrEqual(2);
    expect(leads().some((one) => one.newInteractionsByRole!.some((group) => group.retired)), "the key holds a retired role").toBe(true);
    for (const key of leads()) {
      const reply = await digestOf(system, await digestTokenOf(system, key.user));
      for (const group of reply.body.newInteractionsByRole as Item[]) {
        if (group.retired) expect(group.role.name, "a retired role keeps the name held on the link").not.toBe("");
      }
    }
  }, 180_000);

  it("fr_018 an interaction in a scope the lead may not open is absent in any form, and each interaction is dated by confirmedOn", async () => {
    for (const key of leads()) {
      const reply = await digestOf(system, await digestTokenOf(system, key.user));
      const other = idOfCase("DQ-DIGEST-MEETING-OTHER-SCOPE");
      const inKey = key.newInteractionsByRole!.some((group) => group.interactions.includes("DQ-DIGEST-MEETING-OTHER-SCOPE"));
      if (!inKey) expect(reply.text, `${key.user} must not carry the other scope's meeting`).not.toContain(other);
      for (const group of reply.body.newInteractionsByRole as Item[]) {
        for (const item of group.interactions as Item[]) {
          const stored = system.records.readRow("srih_interactions", item.record.id);
          expect(Date.parse(item.date), `${key.user} dated by confirmedOn`).toBe(Date.parse(String(stored?.srih_confirmedon)));
        }
      }
    }
  }, 180_000);

  it("fr_018 a user who does not hold the lead role gets no such section", async () => {
    const others = keyDigests().filter((one) => !one.refused && one.newInteractionsByRole === undefined);
    expect(others.length, "the key holds users without the lead role").toBeGreaterThan(0);
    for (const key of others) {
      const { body } = await digestOf(system, await digestTokenOf(system, key.user));
      expect(body, key.user).not.toHaveProperty("newInteractionsByRole");
    }
  }, 180_000);
});

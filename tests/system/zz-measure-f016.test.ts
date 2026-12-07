// Temporary: counts store reads for an organisation filled to 300 people. Deleted after the run.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, keyTimelines } from "../support/interaction-doors";
import { seedTable, sweepProfilePath } from "../support/register-doors";
import { creationScopeOf, mayDo, newPersonBody, oneUserPerRoleSet, proposedFacts, registerWrites } from "../support/register-writes";

describe("measure", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("counts", async () => {
    const timeline = keyTimelines().filter((t) => t.recordType === "organisation" && t.expect === "ok").sort((a, b) => b.entries.length - a.entries.length)[0];
    const token = await system.tokenFor(timeline.seededUser);
    const subject = { recordType: "organisation", recordId: timeline.recordId };
    const reads = (id: string | undefined) => system.records.requestLog().filter((e) => e.requestIdentifier === id && !e.fieldNames.includes("srih_requestid")).length;
    const measure = async (label: string) => {
      const first = await interactionDoors.getTimeline(system, token, { ...subject, pageSize: 25 });
      expect(first.status, first.text).toBe(200);
      console.log(label, "entries in key", timeline.entries.length, "first", reads(first.requestId), "rollUpComplete", first.body.rollUpComplete);
      const keyword = await interactionDoors.getTimeline(system, token, { ...subject, pageSize: 25, filters: { q: "e" } });
      console.log(label, "keyword", keyword.status, reads(keyword.requestId));
      if (first.body.nextCursor) {
        const second = await interactionDoors.getTimeline(system, token, { ...subject, pageSize: 25, cursor: first.body.nextCursor });
        console.log(label, "second", second.status, reads(second.requestId));
      }
      const choices = await interactionDoors.getFilterChoices(system, token, subject);
      console.log(label, "choices", choices.status, reads(choices.requestId), "people", (choices.body.people as unknown[]).length);
    };
    await measure("SEEDED");
    const creator = oneUserPerRoleSet().find((user) => mayDo(user, "create", proposedFacts("person", creationScopeOf(user).scope, "general", user)))!;
    const { scope } = creationScopeOf(creator);
    const creatorToken = await system.tokenFor(creator);
    const existing = seedTable("contacts").filter((p) => p.row._parentcustomerid_value === timeline.recordId).length;
    for (let made = 0; made < 300 - existing; made += 1) {
      const created = await registerWrites.createPerson(system, creatorToken, newPersonBody(timeline.recordId, scope, "general"), { key: randomUUID() });
      expect(created.status, created.text).toBe(201);
    }
    await measure("FILLED");
  }, 600_000);
});

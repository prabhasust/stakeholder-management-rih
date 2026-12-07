// T007 (DEC-F016-09, FR-023, FR-029; TS-21 default case). Until the product owner approves CR-F016-06, a calendar-event
// source answers `source_unavailable` for every seeded user, and the source door does not call the calendar mock at
// all (its request log stays empty). F-017's calendar mock and connector are not changed by this feature.
//
// Written first: it fails until T029 builds `source-view.ts` and the `getInteractionSource` door, and until T011 and
// T012 put a calendar-event source and the key's list of them into the pack.
import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedViewOf } from "../../data/synthetic/interaction-answer-key";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { recordsSeed } from "../support/interaction-pack";

const KEY_PATH = "data/synthetic/answer-key/interaction-answer-key.json";

/** The interactions the key says were made from a calendar event. Read from the key, never typed here (FR-032). */
function calendarEventInteractionIds(): string[] {
  if (!existsSync(KEY_PATH)) throw new Error(`${KEY_PATH} is missing: T011 writes it, then run npm run generate.`);
  const key = JSON.parse(readFileSync(KEY_PATH, "utf8")) as { sources?: Array<{ interactionId: string; sourceType: string }> };
  return (key.sources ?? []).filter((source) => source.sourceType === "calendar-event").map((source) => source.interactionId);
}

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-21 a calendar-event source answers source_unavailable by default (DEC-F016-09)", () => {
  it("the pack holds at least one calendar-event source to test with", () => {
    expect(calendarEventInteractionIds().length).toBeGreaterThan(0);
  });

  it("fr_023 every seeded user gets source_unavailable, with no header fields, and no URL", async () => {
    const interactionIds = calendarEventInteractionIds();
    // Who may open each interaction comes from the answer key's own rule over the records seed.
    const view = seedViewOf(recordsSeed()!.records, Date.now());
    let answered = 0;
    for (const user of seededUsers()) {
      const token = await system.tokenFor(user.hubUserId);
      for (const id of interactionIds) {
        const reply = await callBackend(system, token, "GET", `/api/v1/interactions/${id}/source`);
        // A user who may not open the interaction gets 404, or 403 when their role may view no business record at all
        // (contract getInteractionSource). Either way the source is not reached, and the calendar log below proves it.
        if (!view.sees(user, view.byId.get(id))) {
          expect([403, 404], `${user.personaKey} ${id}`).toContain(reply.status);
          continue;
        }
        answered += 1;
        expect(reply.status, `${user.personaKey} ${id}`).toBe(200);
        expect(reply.body?.outcome, `${user.personaKey} ${id}`).toBe("source_unavailable");
        expect(reply.body).not.toHaveProperty("title");
        expect(reply.body).not.toHaveProperty("openUrl");
      }
    }
    expect(answered, "some seeded users may open a calendar-event interaction").toBeGreaterThan(0);
  }, 120_000);

  it("fr_029 the calendar mock's request log stays empty: the door made no call", () => {
    const { mock, runId } = system.outlook.calendar;
    expect(mock.requestLog(runId)).toEqual([]);
  });
});

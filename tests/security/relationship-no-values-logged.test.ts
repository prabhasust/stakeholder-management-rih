// F-025 T034, second part (TS-38; FR-008, FS-SOC-05, threat T-12): no value an assessment holds reaches a log. Through a
// started system, one owner saves an assessment with a distinctive comment and a holder reads every relationship door.
// Afterwards no backend log line and no access-log entry holds a comment from the pack or the one just saved. The access
// log names fields and counts, never values.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { StartedSystem } from "../helpers/started-system";
import { entriesOf, expectedOf, getAs, holders, recordAs, stakeholderOf, startRelationshipSystem, userWhoSaves } from "../support/relationship-key";

const logLines: string[] = [];
let system: StartedSystem;
const SAVED_COMMENT = "Synthetic marker comment for the log scan, never to be logged.";

beforeAll(async () => { system = await startRelationshipSystem((line) => { logLines.push(line); }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Every comment the store holds, longer than a phrase, so a match is the comment and not a common word. */
const commentsInStore = (): string[] => system.records.readRows("srih_assessments")
  .map((row) => String(row.srih_comment ?? ""))
  .filter((comment) => comment.length >= 20);

describe("TS-38 no assessment value is logged (FR-008)", () => {
  it("fs_soc_05 after saving and reading on every door, no log line or access-log entry holds a comment", async () => {
    const saver = userWhoSaves("ASM-RETRY");
    const saved = await recordAs(system, saver, "ASM-RETRY", { relationshipStatus: "steady", sentiment: "neutral", power: 3, proximity: 3, interest: 3, urgency: 3, comment: SAVED_COMMENT });
    expect(saved.status, "the save under test").toBe(201);

    const holder = holders()[0];
    const { kind, id } = stakeholderOf("ASM-COOLING");
    const paths = [`/${kind}/${id}/assessments`, "/priority", "/priority/map", "/heat-map", "/needs-attention"];
    for (const path of paths) expect((await getAs(system, holder, path)).status, path).toBe(200);
    const comments = commentsInStore();
    expect(comments, "the scan has comments to look for").toContain(SAVED_COMMENT);
    expect(comments.length, "the pack's own comments are there too").toBeGreaterThan(10);

    const logged = [logLines.join("\n"), JSON.stringify(system.records.accessLogRows())].join("\n");
    expect(logLines.length, "the backend wrote log lines to scan").toBeGreaterThan(0);
    expect(system.records.accessLogRows().length, "the reads wrote access-log entries to scan").toBeGreaterThan(0);
    expect(comments.filter((comment) => logged.includes(comment))).toEqual([]);
    expect(expectedOf(entriesOf("ASM-COOLING")[0]), "the key is read, so the scan is on real data").toBeDefined();
  }, 120_000);

  it("fs_soc_05 the scan finds a planted comment, so it can fail", () => {
    const planted = `${logLines.join("\n")}\nassessment saved: ${SAVED_COMMENT}`;
    expect(commentsInStore().filter((comment) => planted.includes(comment))).toEqual([SAVED_COMMENT]);
  });
});

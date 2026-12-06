// F-017 T022 mail part (T-ACC-04, T-CAN-01; FR-021, FR-033, SIM-DAT-06, SIM-DAT-07): the answer key's Outlook plants,
// checked through the connectors against the mocks. Every plant is read by its owner and is `not_found` to the user it
// is hidden from; no canary phrase reaches any user but its owner. The test reads the answer key; the hub and the
// mocks never do (SYN-KEY-04). T022 wrote the mail part, T025 the calendar part.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { OutlookAnswerKeyEntry } from "../../data/synthetic/outlook-answer-key";
import { calendarRecords, graphIdOf, mailRecords, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";
import { packItemIdOf, readJson, type SeedRecord } from "../support/outlook-seed-files";

const answerKey = readJson<Array<Partial<OutlookAnswerKeyEntry>>>("data/synthetic/answer-key/answer-key.json");
const canaryPhrases = new Map(readJson<{ canaries: Array<{ itemId: string; phrase: string }> }>("data/synthetic/generated/plants.json").canaries
  .map((canary) => [canary.itemId, canary.phrase]));

/** The answer-key entries for one Outlook backend that hold a test with this id. */
function entriesWith(backend: string, testId: string): OutlookAnswerKeyEntry[] {
  return answerKey.filter((entry): entry is OutlookAnswerKeyEntry =>
    (entry.seededBackends ?? []).includes(backend) && (entry.connectorTests ?? []).some((test) => test.testId === testId));
}

let harness: OutlookHarness;
beforeAll(async () => { harness = await startOutlookHarness(); });
afterAll(async () => { await harness.close(); });

describe("mail (CON-02)", () => {
  const records = new Map(mailRecords().map((record) => [record.itemId, record]));

  it("T-ACC-04: every mail access plant is read by its owner and is not_found to the user it is hidden from", async () => {
    const plants = entriesWith("SYS-002", "T-ACC-04");
    expect(plants.length).toBeGreaterThan(0);
    for (const plant of plants) {
      const record = records.get(plant.itemId) as SeedRecord;
      for (const test of plant.connectorTests.filter((candidate) => candidate.testId === "T-ACC-04")) {
        const result = await harness.mailConnector.readSavedMessage(harness.as(test.personaId), graphIdOf(record));
        const seen = result.status === "success" ? "returned" : result.error.category;
        expect(seen, `${plant.itemId} as ${test.personaId}`).toBe(test.expected);
      }
    }
  });

  it("T-CAN-01: a canary message reaches its owner only", async () => {
    const canaries = entriesWith("SYS-002", "T-CAN-01");
    expect(canaries.length).toBeGreaterThan(0);
    const users = Object.keys(harness.mail.run.tokens);
    for (const canary of canaries) {
      const record = records.get(canary.itemId) as SeedRecord;
      const phrase = canaryPhrases.get(packItemIdOf(canary.itemId));
      for (const userId of users) {
        // Each user reads each canary once, so no user comes near the mock's own throttle.
        const result = await harness.mailConnector.readSavedMessage(harness.as(userId), graphIdOf(record));
        if (userId === canary.ownerUserId) {
          expect(result.status, `${canary.itemId} as its owner`).toBe("success");
          continue;
        }
        expect(result.status === "failure" && result.error.category, `${canary.itemId} as ${userId}`).toBe("not_found");
        if (phrase) expect(JSON.stringify(result)).not.toContain(phrase);
      }
    }
  });
});

describe("calendar (CON-03)", () => {
  const records = new Map(calendarRecords().map((record) => [record.itemId, record]));
  // The caller holds the opt-in state (F-018); here every reader is treated as opted in, so only ownership decides.
  const readAs = (userId: string, record: SeedRecord) =>
    harness.calendarConnector.readEvent(harness.asOnCalendar(userId), { eventRef: graphIdOf(record), optInState: "opted_in" });

  it("T-ACC-04: every calendar access plant is read by its owner and is not_found to the user it is hidden from", async () => {
    const plants = entriesWith("SYS-021", "T-ACC-04");
    expect(plants.length).toBeGreaterThan(0);
    for (const plant of plants) {
      for (const test of plant.connectorTests.filter((candidate) => candidate.testId === "T-ACC-04")) {
        const result = await readAs(test.personaId, records.get(plant.itemId) as SeedRecord);
        // A plant that is also privacy-marked is `skipped` for its owner: no route returns it (D-13).
        const seen = result.status === "success" ? "returned" : result.error.category;
        expect(seen, `${plant.itemId} as ${test.personaId}`).toBe(test.expected === "skipped" ? "not_found" : test.expected);
      }
    }
  });

  it("T-CAN-01: a canary event reaches its owner only", async () => {
    const canaries = entriesWith("SYS-021", "T-CAN-01");
    expect(canaries.length).toBeGreaterThan(0);
    const users = Object.keys(harness.calendar.run.tokens);
    for (const canary of canaries) {
      const record = records.get(canary.itemId) as SeedRecord;
      const phrase = canaryPhrases.get(packItemIdOf(canary.itemId));
      for (const userId of users) {
        // Each user reads each canary once, so no user comes near the mock's own throttle.
        const result = await readAs(userId, record);
        if (userId === canary.ownerUserId) {
          // The owner half of "reaches its owner only": a privacy-marked, malformed or misowned canary fails here.
          expect(result.status, `${canary.itemId} as its owner`).toBe("success");
          continue;
        }
        expect(result.status === "failure" && result.error.category, `${canary.itemId} as ${userId}`).toBe("not_found");
        if (phrase) expect(JSON.stringify(result)).not.toContain(phrase);
      }
    }
  });
});

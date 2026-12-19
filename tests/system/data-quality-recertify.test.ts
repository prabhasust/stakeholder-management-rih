// F-031 T044 (TS-09; FR-006, FR-005, FS-DQ-04): recertify from the Data quality door and from the record's own call (the same door). The next
// review date becomes today plus the period for the type (a position gets 3 months, tested here), `lastRecertifiedOn` is set in the same
// write, the item leaves "Reviews due", the history records who and when, and it works when the review is not due. Then the fault clause.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { expectWriteFaults } from "../support/data-quality-faults";
import { keyUser } from "../support/data-quality-key";
import { expectedNextReview, recertify, stewardWithReviewDue, storedRecord, type RecertifiableType } from "../support/data-quality-recertify";
import { readQuality, versionOf } from "../support/data-quality-steward";
import { auditedHistoryOf } from "../support/register-owners";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const TYPES: RecertifiableType[] = ["person", "organisation", "position"];
const day = (value: unknown): string => String(value ?? "").slice(0, 10);

const reviewsDueIds = async (token: string): Promise<string[]> => {
  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const reply = await callBackend(system, token, "GET", `/api/v1/data-quality/lists/reviews-due?pageSize=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    expect(reply.status, reply.text).toBe(200);
    ids.push(...reply.body.items.map((item: { id: string }) => item.id));
    cursor = reply.body.nextCursor ?? undefined;
  } while (cursor);
  return ids;
};

describe("TS-09 recertify gives today plus the period for the type (FR-006)", () => {
  for (const type of TYPES) {
    it(`fr_006 a data steward recertifies an overdue ${type}: new date, lastRecertifiedOn in the same write, off "Reviews due", who and when in the history`, async () => {
      const { alias, record } = stewardWithReviewDue(type);
      const token = await system.tokenFor(keyUser(alias));
      expect(await reviewsDueIds(token), "the record starts on Reviews due").toContain(record.recordId);
      const version = await versionOf(system, token, type, record.recordId);

      const before = Date.now();
      const reply = await recertify(system, token, type, record.recordId, { version });
      expect(reply.status, reply.text).toBe(200);
      expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "RecordDataQuality", reply.body)).toEqual([]);
      expect(reply.body.nextReviewDate).toBe(expectedNextReview(type));
      expect(reply.body.reviewState).toBe("not-due");

      const stored = storedRecord(system, type, record.recordId)!;
      expect(day(stored.nextReviewDate)).toBe(expectedNextReview(type));
      expect(Date.parse(String(stored.lastRecertifiedOn)), "lastRecertifiedOn is now").toBeGreaterThanOrEqual(before - 1000);
      expect(await reviewsDueIds(token), "the item left Reviews due").not.toContain(record.recordId);

      const history = (await auditedHistoryOf(system, type, record.recordId)).filter((entry) => entry.changes.some((change) => change.field === "lastRecertifiedOn"));
      expect(history.length, "one audited recertification").toBe(1);
      expect(history[0].by).toBe(keyUser(alias));
      expect(Number.isNaN(Date.parse(history[0].at))).toBe(false);
      expect(history[0].changes.map((change) => change.field)).toEqual(expect.arrayContaining(["nextReviewDate", "lastRecertifiedOn"]));
    }, 60_000);
  }

  it("fr_006 recertifying works when the review is not due: the date moves to today plus the period", async () => {
    const { alias, record } = stewardWithReviewDue("person");
    const token = await system.tokenFor(keyUser(alias));
    const first = await recertify(system, token, "person", record.recordId, { version: await versionOf(system, token, "person", record.recordId) });
    expect(first.status, first.text).toBe(200);
    expect(first.body.reviewState).toBe("not-due");
    const again = await recertify(system, token, "person", record.recordId, { version: String(first.body.version) });
    expect(again.status, again.text).toBe(200);
    expect(again.body.nextReviewDate).toBe(expectedNextReview("person"));
  }, 60_000);

  it("fr_006 the record's own call shows the same state the door left", async () => {
    const { alias, record } = stewardWithReviewDue("organisation");
    const token = await system.tokenFor(keyUser(alias));
    const reply = await recertify(system, token, "organisation", record.recordId, { version: await versionOf(system, token, "organisation", record.recordId) });
    expect(reply.status, reply.text).toBe(200);
    const seen = await readQuality(system, token, "organisation", record.recordId);
    expect(seen.body.nextReviewDate).toBe(expectedNextReview("organisation"));
    expect(seen.body.reviewState).toBe("not-due");
    expect(seen.body.actions.mayRecertify).toBe(true);
  }, 60_000);

  it("fr_006 an issue is not a recertifiable type (404) and nothing changes", async () => {
    const token = await system.tokenFor(keyUser("networkSteward"));
    const reply = await recertify(system, token, "issue", "5eed0006-0000-4000-8000-000000005007", { version: "1" });
    expect(reply.status, reply.text).toBe(404);
  });

  it("nfr_005 no If-Match is 400 naming it, no Idempotency-Key is 400", async () => {
    const { alias, record } = stewardWithReviewDue("person");
    const token = await system.tokenFor(keyUser(alias));
    const noVersion = await recertify(system, token, "person", record.recordId, { version: null });
    expect(noVersion.status).toBe(400);
    expect(noVersion.body.field).toBe("If-Match");
    const noKey = await recertify(system, token, "person", record.recordId, { version: "1", key: null });
    expect(noKey.status).toBe(400);
  });
});

describe("TS-09 the fault clause (TS-45)", () => {
  it("fr_006 under the store faults a recertify gives 429 or 503 and the record is not half written", async () => {
    const { alias, record } = stewardWithReviewDue("person");
    const token = await system.tokenFor(keyUser(alias));
    const version = await versionOf(system, token, "person", record.recordId);
    const call = async (on: StartedSystem) => recertify(on, await on.tokenFor(keyUser(alias)), "person", record.recordId, { version });
    await expectWriteFaults(call, system, "recertifyRecord", async () => {
      const after = await readQuality(system, token, "person", record.recordId);
      expect(after.body.version, "bad data made no change").toBe(version);
      expect(storedRecord(system, "person", record.recordId)?.lastRecertifiedOn ?? null).toBeNull();
    });
  }, 300_000);
});

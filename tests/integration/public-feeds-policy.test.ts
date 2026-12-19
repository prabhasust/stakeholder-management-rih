// T041: CON-15 `readPolicyItems` and `readOpenConsultations` against the feeds mock (FR-002, FR-003, US2-1, US2-2,
// US2-3, FS-R2-19; T-POL-01, T-CNS-01, T-CNS-02). The expected ids come from the answer key and the expected fields
// from the seed. The mock is started on port 0 by the harness, so no identity-seed review record is needed.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Consultation, FeedPage, OpenConsultations, PolicyItem, PublicFeedsPort } from "../../connectors/public-sources/port";
import { answerKeyEntry, daysFromT, SIMULATION_NOW, startPublicSources, type PublicSourcesHarness } from "../helpers/public-sources-harness";
import { connectFeeds, FEEDS_SOURCE_ID } from "../helpers/public-sources-connectors";
import { answerKeyPolicyIds, consultationAsPolicyItemOf, consultationOf, feedsRecord, policyItemOf } from "../helpers/public-sources-expected";

const OPEN_CONSULTATION = "PACK-ITEM-730001";
const CLOSED_CONSULTATION = "PACK-ITEM-730002";
const POLICY_ITEM_AT_MINUS_60 = "PACK-ITEM-720001";
const POLICY_ITEM_AT_MINUS_20 = "PACK-ITEM-720002";
// F-045 (pack 2.33.0, T035) adds three items to the policy read: the consultation 730004 (published -30, closes +7) and the policy
// items 720003 (-10) and 720004 (-6). F-037's answer key does not list them; F-045's own key does (policy-watch-answer-key.json).
const F045_CONSULTATION_AT_MINUS_30 = "PACK-ITEM-730004";
const F045_POLICY_ITEM_AT_MINUS_10 = "PACK-ITEM-720003";
const F045_POLICY_ITEM_AT_MINUS_6 = "PACK-ITEM-720004";

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

/** Reads policy items from a position `sinceDays` from T and returns the page, or fails the test. */
async function readPolicyFrom(port: PublicFeedsPort, sinceDays: number): Promise<FeedPage<PolicyItem>> {
  const start = port.startPosition("policy_items", daysFromT(sinceDays).toISOString());
  if (start.status !== "success") throw new Error("startPosition failed");
  const result = await port.readPolicyItems({ sourceId: FEEDS_SOURCE_ID }, start.value);
  if (result.status !== "success") throw new Error(`the read failed: ${result.error.category}`);
  return result.value;
}

/** Reads the open consultations of a run whose simulated clock stands at `clockNow` (default: T). */
async function readOpen(clockNow: Date = SIMULATION_NOW): Promise<OpenConsultations> {
  const run = harness.newRun("feeds", SIMULATION_NOW, clockNow);
  const { port } = connectFeeds(harness, run);
  const result = await port.readOpenConsultations({ sourceId: FEEDS_SOURCE_ID });
  if (result.status !== "success") throw new Error(`the read failed: ${result.error.category}`);
  return result.value;
}

describe("T-POL-01 a policy read returns the items published after the position (FR-002, US2-1)", () => {
  it("fr_002 from -40 days the -20 day item comes back and the -60 day item does not, as the answer key says", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readPolicyFrom(port, -40);

    expect(answerKeyPolicyIds(-40)).toEqual([POLICY_ITEM_AT_MINUS_20]);
    expect(page.items.map((item) => item.itemId)).toEqual([F045_CONSULTATION_AT_MINUS_30, POLICY_ITEM_AT_MINUS_20, F045_POLICY_ITEM_AT_MINUS_10, F045_POLICY_ITEM_AT_MINUS_6]);
    expect(page.items.map((item) => item.itemId)).not.toContain(POLICY_ITEM_AT_MINUS_60);
    expect(page.hasMore).toBe(false);
  });

  it("fr_002 from -70 days both items come back, oldest first, each with every field of the seed record", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readPolicyFrom(port, -70);

    expect(answerKeyPolicyIds(-70)).toEqual([POLICY_ITEM_AT_MINUS_60, POLICY_ITEM_AT_MINUS_20]);
    expect(page.items.map((item) => item.itemId)).toEqual([POLICY_ITEM_AT_MINUS_60, F045_CONSULTATION_AT_MINUS_30, POLICY_ITEM_AT_MINUS_20, F045_POLICY_ITEM_AT_MINUS_10, F045_POLICY_ITEM_AT_MINUS_6]);
    expect(page.items).toEqual([
      policyItemOf(feedsRecord(POLICY_ITEM_AT_MINUS_60)), consultationAsPolicyItemOf(feedsRecord(F045_CONSULTATION_AT_MINUS_30)), policyItemOf(feedsRecord(POLICY_ITEM_AT_MINUS_20)),
      policyItemOf(feedsRecord(F045_POLICY_ITEM_AT_MINUS_10)), policyItemOf(feedsRecord(F045_POLICY_ITEM_AT_MINUS_6)),
    ]);
  });

  it("fr_002 the position is inclusive: from exactly -60 days the -60 day item is returned", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readPolicyFrom(port, -60);

    expect(page.items.map((item) => item.itemId)).toEqual([POLICY_ITEM_AT_MINUS_60, F045_CONSULTATION_AT_MINUS_30, POLICY_ITEM_AT_MINUS_20, F045_POLICY_ITEM_AT_MINUS_10, F045_POLICY_ITEM_AT_MINUS_6]);
  });

  it("fr_002 the next position is the time and id of the last item, for the policy feed with no organisation, and reading from it returns nothing new", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));
    const first = await readPolicyFrom(port, -40);

    // The last item read is now F-045's 720004 at -6 days (it was 720002 at -20 before F-045).
    expect(first.nextPosition).toEqual({ feed: "policy_items", since: daysFromT(-6).toISOString(), seenAtSince: [F045_POLICY_ITEM_AT_MINUS_6] });
    expect(first.nextPosition.organisationName).toBeUndefined();

    const again = await port.readPolicyItems({ sourceId: FEEDS_SOURCE_ID }, first.nextPosition);
    expect(again.status === "success" && again.value.items).toEqual([]);
  });

  it("fr_002 a read of the policy feed with the directory feed's position is bad_data naming the feed, and sends nothing", async () => {
    const run = harness.newRun("feeds");
    const { port } = connectFeeds(harness, run);
    const directoryPosition = port.startPosition("directory", daysFromT(-30).toISOString(), "City and Environment Directorate");
    if (directoryPosition.status !== "success") throw new Error("startPosition failed");

    const result = await port.readPolicyItems({ sourceId: FEEDS_SOURCE_ID }, directoryPosition.value);

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "feed" } });
    expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(0);
  });
});

describe("T-CNS-01 an open read returns only the consultations open now (FR-003, US2-1, US2-2)", () => {
  it("fr_003 at T only the consultation closing 21 days later is returned, and the one that closed 30 days ago is not", async () => {
    const open = await readOpen();

    // F-045's 730004 opens at -30 and closes at +7, so it is also open at T, after 730001 (opened at -243).
    expect(open.items.map((consultation) => consultation.itemId)).toEqual([OPEN_CONSULTATION, F045_CONSULTATION_AT_MINUS_30]);
    expect(answerKeyEntry(OPEN_CONSULTATION)?.expectedConnectorResults).toContainEqual(
      expect.objectContaining({ test: "T-CNS-01", expected: expect.stringContaining("open read at T: yes") }));
    expect(answerKeyEntry(CLOSED_CONSULTATION)?.expectedConnectorResults).toContainEqual(
      expect.objectContaining({ test: "T-CNS-01", expected: expect.stringContaining("open read at T: no") }));
  });

  it("fr_003 a consultation closing exactly now is not returned, and one closing a millisecond later is", async () => {
    const closesAt = daysFromT(21);

    const atClosing = await readOpen(closesAt);
    const justBefore = await readOpen(new Date(closesAt.getTime() - 1));

    expect(atClosing.items).toEqual([]);
    expect(justBefore.items.map((consultation) => consultation.itemId)).toEqual([OPEN_CONSULTATION]);
  });

  it("fr_003 a consultation opening exactly now is returned (open means opensAt <= now < closesAt)", async () => {
    const open = await readOpen(daysFromT(-243));

    expect(open.items.map((consultation) => consultation.itemId)).toEqual([OPEN_CONSULTATION]);
  });

  it("fr_003 two consultations open at the same time are returned oldest opening first", async () => {
    const open = await readOpen(daysFromT(-60));

    expect(open.items.map((consultation) => consultation.itemId)).toEqual([OPEN_CONSULTATION, CLOSED_CONSULTATION]);
  });

  it("fr_003 each consultation carries its questions and a reference to a PDF paper, and no body", async () => {
    const open = await readOpen();

    const [consultation]: Consultation[] = open.items;
    expect(consultation).toEqual(consultationOf(feedsRecord(OPEN_CONSULTATION)));
    expect(consultation.questions.length).toBeGreaterThan(0);
    expect(consultation.paper.fileType).toBe("application/pdf");
    expect(Object.keys(consultation.paper).sort()).toEqual(["fileType", "link", "publishedAt", "title"]);
    expect(Object.keys(consultation).sort()).toEqual(["closesAt", "itemId", "opensAt", "organisationName", "paper", "questions", "title"]);
  });
});

describe("T-CNS-02 the B4 consultation is in both reads with one item id (FR-003, US2-3, FS-R2-19)", () => {
  it("fr_003 it is open at T, opened 243 days before and closes 21 days after", async () => {
    const [consultation] = (await readOpen()).items;

    expect(consultation.opensAt).toBe(daysFromT(-243).toISOString());
    expect(consultation.closesAt).toBe(daysFromT(21).toISOString());
  });

  it("fr_003 a policy read from before it opened lists it as itemKind consultation with the same itemId as the open read", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));

    const page = await readPolicyFrom(port, -250);
    const open = await readOpen();

    const listed = page.items.find((item) => item.itemKind === "consultation" && item.itemId === OPEN_CONSULTATION);
    expect(listed).toEqual(consultationAsPolicyItemOf(feedsRecord(OPEN_CONSULTATION)));
    expect(open.items[0].itemId).toBe(listed?.itemId);
    expect(page.items.filter((item) => item.itemId === OPEN_CONSULTATION)).toHaveLength(1);
  });
});

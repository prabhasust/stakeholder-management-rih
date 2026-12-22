// F-045 T037 (T-READ-03, T-LIST-04; FR-001, FR-002, US1-4, US4-4): a re-published closing date updates the one stored item and keeps
// its links and decisions; after a consultation's closing date passes in simulated time the next read keeps the item, now Closed, with its
// links kept.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { consultationStatusOf } from "../../../services/bff/src/policy-watch/consultation-status";
import { API } from "../../support/records-mock-client";
import { ok } from "../../support/records-model-fixtures";
import { sample } from "../../support/records-samples";
import { LEAD } from "../../support/register-store-harness";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

const ITEMS = "srih_watchitems";
const B4 = "PACK-ITEM-730001";
const CLOSING = "PACK-ITEM-730004";
const DAY = 86_400_000;

let bench: JobBench;
beforeAll(async () => { bench = await startJobBench(); });
afterAll(async () => { await bench.close(); });

const records = () => bench.harness.records;
const run = () => records().running.run;
const rowsOf = (entitySet: string) => records().running.mock.readRows(run().runId, entitySet);
const itemRow = (sourceItemId: string) => rowsOf(ITEMS).filter((row) => row.srih_sourceitemid === sourceItemId);
const asLead = (method: string, path: string, body?: unknown) => records().running.call(LEAD, method, path, { body, headers: { "If-None-Match": "*" } });

/** A decision and an issue link on a stored item, written as the lead, so the test can see them survive a re-read. */
async function addDecisionAndLink(sourceItemId: string): Promise<void> {
  const [item] = itemRow(sourceItemId);
  const itemId = String(item.srih_watchitemid ?? item.id);
  const lead = records().as(LEAD);
  const person = ok(await records().connector.createRecord(lead, "person", sample.person()));
  const issue = ok(await records().connector.createRecord(lead, "issue", sample.issue({})));
  const decision = await asLead("PATCH", `${API}/srih_watchdecisions(${randomUUID()})`, {
    "srih_watchitem@odata.bind": `/${ITEMS}(${itemId})`, srih_targetkind: "person", srih_target: person.id, srih_outcome: "rejected",
  });
  expect(decision.status, JSON.stringify(decision.body)).toBe(204);
  const link = await asLead("PATCH", `${API}/srih_watchitemissues(${randomUUID()})`, {
    "srih_watchitem@odata.bind": `/${ITEMS}(${itemId})`, "srih_issue@odata.bind": `/srih_issues(${issue.id})`, srih_linksource: "by_hand",
  });
  expect(link.status, JSON.stringify(link.body)).toBe(204);
}

type FeedsState = { seedRecords: Array<{ itemId: string }>; playPolicyPublish(record: unknown, at: Date, closesAt?: Date): string };
const feedsState = () => bench.harness.sources.manager.getBackendState<FeedsState>(bench.harness.feedsRun.runId) as FeedsState;

describe("T-READ-03 a re-published closing date (fr_001, fr_002)", () => {
  it("fr_002 updates the one item's closing date and keeps its links and decisions", async () => {
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    await addDecisionAndLink(B4);
    const itemsBefore = rowsOf(ITEMS).length;
    const decisionsBefore = rowsOf("srih_watchdecisions").length;
    const linksBefore = rowsOf("srih_watchitemissues").length;
    expect(decisionsBefore).toBeGreaterThan(0);
    expect(linksBefore).toBeGreaterThan(0);

    bench.harness.setNow(new Date(bench.harness.now().getTime() + 3_600_000));
    const closesAt = new Date(bench.harness.now().getTime() + 40 * DAY);
    const outcome = feedsState().playPolicyPublish(feedsState().seedRecords.find((record) => record.itemId === B4), bench.harness.now(), closesAt);
    expect(outcome).toBe("closing-time-changed");

    expect((await bench.runOnce()).outcome).toBe("succeeded");
    const rows = itemRow(B4);
    expect(rows).toHaveLength(1);
    expect(Date.parse(String(rows[0].srih_closesat))).toBe(closesAt.getTime());
    expect(rowsOf(ITEMS)).toHaveLength(itemsBefore);
    expect(rowsOf("srih_watchdecisions")).toHaveLength(decisionsBefore);
    expect(rowsOf("srih_watchitemissues")).toHaveLength(linksBefore);
  });
});

describe("T-LIST-04 a consultation that closes during the run (fr_001, us4_4)", () => {
  it("fr_001 is kept by the next read, now Closed, and its links are kept", async () => {
    const [before] = itemRow(CLOSING);
    expect(before, "the closing consultation is stored by the first read").toBeDefined();
    const closesAt = String(before.srih_closesat);
    expect(consultationStatusOf(closesAt, bench.harness.now())).toBe("open");
    await addDecisionAndLink(CLOSING);
    const linksBefore = rowsOf("srih_watchitemissues").length;
    const itemsBefore = rowsOf(ITEMS).length;

    bench.harness.setNow(new Date(Date.parse(closesAt) + DAY));
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    const rows = itemRow(CLOSING);
    expect(rows).toHaveLength(1);
    expect(String(rows[0].srih_closesat)).toBe(closesAt);
    expect(consultationStatusOf(String(rows[0].srih_closesat), bench.harness.now())).toBe("closed");
    expect(rowsOf(ITEMS)).toHaveLength(itemsBefore);
    expect(rowsOf("srih_watchitemissues")).toHaveLength(linksBefore);
  });
});

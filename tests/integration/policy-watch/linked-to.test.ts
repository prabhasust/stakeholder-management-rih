// F-045 T057 (T-LNK-02; FR-009, FS-REG-09, FS-POS-02, US2-5): `listLinkedWatchItems`, the lists on the issue page and the person page.
// For the viewer: the linked watch items they may open, each with kind, title, closing date and Open or Closed; an item they may not open is
// absent, and the page of an issue or person they may not open is 404 exactly as a missing one. Removed (archived) links are not listed.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hubIdOfPackItem, seededRoleIds } from "../../helpers/policy-watch-pack-ids";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

let bench: JobBench;
let hubIdOfSourceItem: Map<string, string>;

interface KeyUser { hubUserId: string; mayAct?: boolean; seesItem?: boolean }
interface Summary { id: string; kind: string; title: string; closesAt?: string; consultationStatus?: string }
interface Linked { items: Summary[]; moreNotShown: boolean }

beforeAll(async () => {
  bench = await startJobBench();
  expect((await bench.runOnce()).outcome).toBe("succeeded");
  const mock = bench.harness.records.running;
  hubIdOfSourceItem = new Map(mock.mock.readRows(mock.run.runId, "srih_watchitems").map((row) => [String(row.srih_sourceitemid), String(row.srih_watchitemid)]));
});
afterAll(async () => { await bench?.close(); });

const lead = () => (bench.harness.answerKey().entries[0].users as KeyUser[]).find((user) => user.mayAct)!.hubUserId;
const retailUser = () => (bench.harness.answerKey().entries.find((entry) => entry.caseId === "no-access-users")!.users as KeyUser[]).find((user) => !user.seesItem)!.hubUserId;
const ROLE = () => seededRoleIds("stakeholder")[0];
/** The store stamps a link with its own clock, so two links made in one millisecond would tie for "newest first". */
const later = () => new Promise((resolve) => setTimeout(resolve, 20));
const linkedTo = (user: string, kind: string, id: string) => bench.harness.callDoor(user, "GET", `/linked-to/${kind}/${id}`);
const linkItem = (source: string, body: unknown) =>
  bench.harness.callDoor(lead(), "POST", `/items/${hubIdOfSourceItem.get(source)}/links`, { body, headers: { idempotencyKey: randomUUID() } });

describe("T-LNK-02 the issue page and the person page list the linked items the viewer may open (fr_009, US2-5)", () => {
  it("fr_009 an issue shows its linked items with kind, title, closing date and Open or Closed, the newest link first", async () => {
    const issue = hubIdOfPackItem("PACK-ISS-80001");
    expect((await linkItem("PACK-ITEM-720001", { issue })).status).toBe(200);
    await later();
    expect((await linkItem("PACK-ITEM-730001", { issue })).status).toBe(200);
    const reply = await linkedTo(lead(), "issues", issue);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    const listed = reply.body as Linked;
    expect(listed.moreNotShown).toBe(false);
    expect(listed.items.map((item) => item.id)).toEqual([hubIdOfSourceItem.get("PACK-ITEM-730001"), hubIdOfSourceItem.get("PACK-ITEM-720001")]);
    expect(listed.items[0]).toMatchObject({ kind: "consultation", consultationStatus: "open" });
    expect(listed.items[0].closesAt).toBeTruthy();
    expect(listed.items[1].kind).toBe("policy_item");
    expect(listed.items[1].closesAt).toBeUndefined();
    expect(listed.items.every((item) => item.title.length > 0)).toBe(true);
  });

  it("fr_009 a person shows its linked items the same way, and an item that has closed shows Closed", async () => {
    const person = hubIdOfPackItem("PACK-PER-3001");
    expect((await linkItem("PACK-ITEM-730004", { person, role: ROLE() })).status).toBe(200);
    await later();
    expect((await linkItem("PACK-ITEM-720001", { person, role: ROLE() })).status).toBe(200);
    bench.advance(8 * 86_400_000);
    const listed = (await linkedTo(lead(), "people", person)).body as Linked;
    expect(listed.items.map((item) => item.id)).toEqual([hubIdOfSourceItem.get("PACK-ITEM-720001"), hubIdOfSourceItem.get("PACK-ITEM-730004")]);
    expect(listed.items.find((item) => item.kind === "consultation")).toMatchObject({ consultationStatus: "closed" });
  });

  it("fr_009 an item the viewer may not open is absent: a Retail-facing viewer of a shared person sees none of the Network items", async () => {
    // The lead links a Retail-facing person to a Network item straight in the store (the door refuses a different scope), so the row exists
    // but the store gives it only to a viewer who may open both ends.
    const person = hubIdOfPackItem("PACK-PER-80001");
    const made = await bench.harness.records.connector.createRecord(bench.harness.records.as(lead()), "link", {
      person, artefact: `watch-item:${hubIdOfSourceItem.get("PACK-ITEM-720001")}`, role: ROLE(), linkType: "mentioned", roleSource: "user", linkDate: "2026-12-18",
    });
    expect(made.status, JSON.stringify(made)).toBe("success");
    const asLead = (await linkedTo(lead(), "people", person)).body as Linked;
    expect(asLead.items.map((item) => item.id)).toContain(hubIdOfSourceItem.get("PACK-ITEM-720001"));
    const asRetail = await linkedTo(retailUser(), "people", person);
    if (asRetail.status === 200) expect((asRetail.body as Linked).items).toEqual([]);
    else expect([403, 404]).toContain(asRetail.status);
    expect(JSON.stringify(asRetail.body)).not.toContain(hubIdOfSourceItem.get("PACK-ITEM-720001"));
  });

  it("fr_009 a removed (archived) link is not listed", async () => {
    const issue = hubIdOfPackItem("PACK-ISS-80001");
    const shown = ((await bench.harness.callDoor(lead(), "GET", `/items/${hubIdOfSourceItem.get("PACK-ITEM-720001")}`)).body as { links: Array<{ linkId: string; version: string; issue?: { issueId: string } }> }).links.find((entry) => entry.issue?.issueId === issue)!;
    const removed = await bench.harness.callDoor(lead(), "DELETE", `/items/${hubIdOfSourceItem.get("PACK-ITEM-720001")}/links/${shown.linkId}`, { headers: { idempotencyKey: randomUUID(), ifMatch: shown.version } });
    expect(removed.status, JSON.stringify(removed.body)).toBe(200);
    const listed = (await linkedTo(lead(), "issues", issue)).body as Linked;
    expect(listed.items.map((item) => item.id)).toEqual([hubIdOfSourceItem.get("PACK-ITEM-730001")]);
  });

  it("fr_009 an issue or person the viewer may not open is 404, with the body of a missing id", async () => {
    const steward = (bench.harness.answerKey().entries[0].users as KeyUser[]).filter((user) => user.mayAct)[1].hubUserId;
    const hidden = await linkedTo(steward, "issues", hubIdOfPackItem("PACK-ISS-80003"));
    const missing = await linkedTo(steward, "issues", randomUUID());
    expect(hidden.status).toBe(404);
    expect(missing.status).toBe(404);
    expect(hidden.body).toEqual(missing.body);
    expect((await linkedTo(steward, "people", hubIdOfPackItem("PACK-PER-80001"))).body).toEqual(missing.body);
  });

  it("fr_009 an unknown kind or an id that is not an id is 400 naming the field, and a query string is refused", async () => {
    expect((await linkedTo(lead(), "interactions", randomUUID())).body).toMatchObject({ kind: "bad_request", field: "recordKind" });
    expect((await linkedTo(lead(), "issues", "not-an-id")).body).toMatchObject({ kind: "bad_request", field: "recordId" });
    const withQuery = await bench.harness.callDoor(lead(), "GET", `/linked-to/issues/${randomUUID()}`, { query: { pageSize: "5" } });
    expect(withQuery.body).toMatchObject({ kind: "bad_request", field: "pageSize" });
  });
});

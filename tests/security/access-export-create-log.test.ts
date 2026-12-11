// pr feedback 1 item 9 (FR-015, FR-017, FR-029): two answers from the review. A partial export logs the rows it
// returned and names the refusal of the rest with `refusal=<receipt>`; when that entry cannot be written nothing is
// returned (fail closed). A create writes its entry before the store call, naming no record, and once the record
// exists a second entry names its id; a failed create adds a `failed` entry that names none. Synthetic data only.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { ROLE_RIGHTS, type Grant } from "../../packages/access-model";
import { accessCallerFor, AccessWorld } from "../support/access-world";
import { DETAIL_KEYS } from "../support/access-log-detail";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const engagers = key.seededHubUsers.filter((user) => user.roles.length === 1 && user.roles[0] === "engager" && user.clearance.network === "restricted");
/** An engager exports only records they are responsible for (FS 2.2); the other's record is refused. */
const [exporter, other] = engagers;

/**
 * F-033 CR-F033-02 E narrowed the engager's export to "own saved view", and no saved view exists until F-027, so no real
 * role can now be refused part of an export: no right varies by row within one table. What these tests check is the
 * logging mechanism (the `refusal=` detail and failing closed), not the role table, so they give the engager the earlier
 * "own records" export grant for their duration only and put the real table back after. The narrowed right itself is
 * tested in migration-access-rules.test.ts and access-role-matrix.test.ts.
 */
const OWN_RECORDS_EXPORT: Grant[] = [{ kindClass: "business", condition: "own" }];
const engagerRights = ROLE_RIGHTS.engager as { export: readonly Grant[] };
let realEngagerExport: readonly Grant[];
beforeEach(() => { realEngagerExport = engagerRights.export; engagerRights.export = OWN_RECORDS_EXPORT; });
afterEach(() => { engagerRights.export = realEngagerExport; });

let world: AccessWorld;
beforeEach(() => { world = new AccessWorld(); });

const interaction = (owner: SeededHubUserEntry) => world.store.put("interaction", {
  scope: "network", sensitivity: "general", responsiblePerson: owner.hubUserId, subject: "Synthetic meeting", interactionType: "meeting",
  // F-016 CR-F016-02 A: confirmed, because another user's draft is missing to the exporter and so is not "refused".
  occurredAt: "2026-01-05T00:00:00.000Z", status: "confirmed",
});
const detailKeys = (detail: string | undefined) => String(detail ?? "").split(";").filter(Boolean).map((pair) => pair.split("=")[0]);

describe("a partial export names the refusal of the rest", () => {
  it("fr_015 logs the returned rows only, with refusal=<receipt> in detail", async () => {
    expect(other).toBeDefined();
    const own = interaction(exporter);
    interaction(other);
    const exported = await world.recordsFor(accessCallerFor(exporter, "req-partial")).exportRows("interaction", {});
    expect(exported.status === "success" && exported.value.rows.map((row) => row.id)).toEqual([own]);
    const entries = world.log.entries.filter((entry) => entry.action === "export");
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ outcome: "allowed", recordIds: own, recordCount: 1 });
    expect(entries[0].detail).toMatch(/;refusal=(role|action|scope|sensitivity|field)$/);
    expect(detailKeys(entries[0].detail).filter((detailKey) => !DETAIL_KEYS.includes(detailKey))).toEqual([]);
  });

  it("fr_015 a whole export names no refusal", async () => {
    interaction(exporter);
    await world.recordsFor(accessCallerFor(exporter)).exportRows("interaction", {});
    const [entry] = world.log.entries.filter((logged) => logged.action === "export");
    expect(detailKeys(entry.detail)).not.toContain("refusal");
  });

  it("fr_017 when the partial export's entry cannot be written nothing is returned", async () => {
    interaction(exporter);
    interaction(other);
    world.log.unavailable = true;
    const exported = await world.recordsFor(accessCallerFor(exporter)).exportRows("interaction", {});
    expect(exported.status === "failure" && exported.error.category).toBe("log_unavailable");
  });
});

describe("a create names the new record once it exists", () => {
  const fields = () => ({
    scope: "network", sensitivity: "general", responsiblePerson: exporter.hubUserId, subject: "Synthetic new meeting",
    interactionType: "meeting", occurredAt: "2026-01-05T00:00:00.000Z", status: "draft",
  });

  it("fr_015 writes the entry before the call naming none, then an entry naming the new id", async () => {
    const created = await world.recordsFor(accessCallerFor(exporter)).create("interaction", fields());
    expect(created.status).toBe("success");
    if (created.status !== "success") return;
    const creates = world.log.entries.filter((entry) => entry.action === "create");
    expect(creates.map((entry) => [entry.outcome, entry.recordIds, entry.recordCount])).toEqual([
      ["allowed", undefined, 0], ["allowed", created.value.id, 1],
    ]);
  });

  it("fr_017 a failed create adds a failed entry that names no record", async () => {
    world.store.writesFail = true;
    const created = await world.recordsFor(accessCallerFor(exporter)).create("interaction", fields());
    expect(created.status).toBe("failure");
    const creates = world.log.entries.filter((entry) => entry.action === "create");
    expect(creates.map((entry) => [entry.outcome, entry.recordIds, entry.recordCount])).toEqual([
      ["allowed", undefined, 0], ["failed", undefined, 0],
    ]);
  });
});

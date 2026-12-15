// T118 (FR-016, FR-017, FR-008; pr feedback 1 item 3): a search is logged the way a read is. The hits the hub keeps
// pass through loggedReadOf, and a kept hit on a restricted record writes a `read` entry naming it before the reply.
// When that entry cannot be written the search fails closed with log_unavailable. A hit the user may not see is dropped
// and named in no entry. A search that keeps only general hits outside a ring-fenced scope writes no entry (AM-14).
// Synthetic data only.
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { accessCallerFor, AccessWorld } from "../support/access-world";
import { DETAIL_KEYS } from "../support/access-log-detail";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
/** A network engager cleared to restricted. */
const reader = key.seededHubUsers.find((user) => user.personaKey === "engager" && user.clearance.network === "restricted")!;
/** A network engager cleared only to general: the restricted hit is dropped for them. */
const generalReader = key.seededHubUsers.find((user) => user.personaKey === "engager" && user.clearance.network === "general")!;
/** A retail-facing engager; retail-facing is the ring-fenced scope in the seeded settings, so even general reads are logged. */
const retailReader = key.seededHubUsers.find((user) => user.personaKey === "engager" && user.clearance["retail-facing"] !== undefined)!;

let world: AccessWorld;
beforeEach(() => {
  world = new AccessWorld();
  world.store.searchFindsSubjects = true;
});

const interaction = (scope: string, sensitivity: string, subject: string) => world.store.put("interaction", {
  scope, sensitivity, responsiblePerson: reader.hubUserId, subject, interactionType: "meeting",
  // F-016 CR-F016-02 A: confirmed, because another user's draft is missing to the searcher, not a hit they may not see.
  occurredAt: "2026-01-05T00:00:00.000Z", status: "confirmed",
});
const readEntriesNaming = (id: string) => world.log.entries.filter((entry) => entry.action === "read" && JSON.stringify(entry).includes(id));

describe("T118 search hits are logged like reads", () => {
  it("fr_016 a kept hit on a restricted record writes one allowed read entry naming it, with only section 8 detail keys", async () => {
    const restricted = interaction("network", "restricted", "Synthetic working group preparation");
    const searched = await world.recordsFor(accessCallerFor(reader)).search("working group");
    expect(searched.status).toBe("success");
    expect(searched.status === "success" && searched.value.hits.map((hit) => hit.id)).toEqual([restricted]);
    const entries = readEntriesNaming(restricted);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ outcome: "allowed", actingUser: reader.hubUserId, recordTable: "srih_interaction", writer: "service" });
    const keys = String(entries[0].detail ?? "").split(";").filter(Boolean).map((pair) => pair.split("=")[0]);
    expect(keys.filter((detailKey) => !DETAIL_KEYS.includes(detailKey))).toEqual([]);
  });

  it("fr_008 a user below the record's clearance gets no hit on it and no entry names it", async () => {
    const restricted = interaction("network", "restricted", "Synthetic working group preparation");
    const searched = await world.recordsFor(accessCallerFor(generalReader)).search("working group");
    expect(searched.status === "success" && searched.value.hits).toEqual([]);
    expect(readEntriesNaming(restricted)).toEqual([]);
  });

  it("fr_017 when the entry for a restricted hit cannot be written the search fails closed with log_unavailable", async () => {
    interaction("network", "restricted", "Synthetic working group preparation");
    world.log.unavailable = true;
    const searched = await world.recordsFor(accessCallerFor(reader)).search("working group");
    expect(searched.status === "failure" && searched.error.category).toBe("log_unavailable");
  });

  it("fr_016 hits from two tables in a ring-fenced scope are each named, one entry per table for the one request", async () => {
    const interactionId = world.store.put("interaction", { scope: "retail-facing", sensitivity: "general", responsiblePerson: retailReader.hubUserId, subject: "Synthetic tariff round table" });
    const riskId = world.store.put("risk", { scope: "retail-facing", sensitivity: "general", responsiblePerson: retailReader.hubUserId, subject: "Synthetic tariff round table risk" });
    const searched = await world.recordsFor(accessCallerFor(retailReader, "req-two-tables")).search("tariff round table");
    expect(searched.status === "success" && searched.value.hits.map((hit) => hit.id).sort()).toEqual([interactionId, riskId].sort());
    const reads = world.log.entries.filter((entry) => entry.action === "read" && entry.requestId === "req-two-tables");
    // recordTable holds one table (data-model section 8), so the request writes one entry per table it read.
    expect(reads.map((entry) => [entry.recordTable, entry.receipt, entry.outcome]).sort()).toEqual([
      ["srih_interaction", "scope", "allowed"], ["srih_risk", "scope", "allowed"],
    ]);
    expect(readEntriesNaming(interactionId)).toHaveLength(1);
    expect(readEntriesNaming(riskId)).toHaveLength(1);
  });

  // pr feedback 2, decision 14 (security lead): a page that dropped a hit must not hint, by its cursor, that hidden
  // records exist. The cursor is dropped when the hub dropped a hit, and kept when every hit was kept.
  it("fr_008 a page that dropped a hit the user may not see carries no nextCursor", async () => {
    interaction("network", "restricted", "Synthetic working group preparation");
    interaction("network", "general", "Synthetic working group follow-up");
    world.store.searchNextCursor = "synthetic-next-page";
    const searched = await world.recordsFor(accessCallerFor(generalReader)).search("working group");
    expect(searched.status).toBe("success");
    expect(searched.status === "success" && searched.value.hits).toHaveLength(1);
    expect(searched.status === "success" && "nextCursor" in searched.value).toBe(false);
  });

  // F-015 W2: a role-lens search must be able to tell that it stopped because the hub dropped a hit and so left the cursor out.
  it("fr_008 a page that dropped a hit with more behind it says so (droppedAHit); one that kept every hit does not", async () => {
    interaction("network", "restricted", "Synthetic working group preparation");
    interaction("network", "general", "Synthetic working group follow-up");
    world.store.searchNextCursor = "synthetic-next-page";
    const dropped = await world.recordsFor(accessCallerFor(generalReader)).search("working group");
    expect(dropped.status === "success" && dropped.value.droppedAHit).toBe(true);
    const kept = await world.recordsFor(accessCallerFor(reader)).search("working group");
    expect(kept.status === "success" && kept.value.droppedAHit).toBeUndefined();
  });

  it("fr_029 a page that dropped no hit keeps the store's nextCursor", async () => {
    interaction("network", "general", "Synthetic working group follow-up");
    world.store.searchNextCursor = "synthetic-next-page";
    const searched = await world.recordsFor(accessCallerFor(generalReader)).search("working group");
    expect(searched.status === "success" && searched.value.nextCursor).toBe("synthetic-next-page");
  });

  it("fr_016 a search keeping only general hits outside a ring-fenced scope writes no read entry", async () => {
    interaction("network", "general", "Synthetic working group preparation");
    const searched = await world.recordsFor(accessCallerFor(reader)).search("working group");
    expect(searched.status === "success" && searched.value.hits).toHaveLength(1);
    expect(world.log.entries.filter((entry) => entry.action === "read")).toEqual([]);
  });
});

// pr review "Worth fixing" 1 (FR-029, SC-013, Q7): the hub checks only the hits of the page it read, so the store's
// total, which also counts matches on later pages, may include records the user may not see.
describe("FR-029 the search total counts only hits the hub checked and the user may see", () => {
  it("fr_029 a store total that also counts later pages is not passed on: the total is this page's visible hits", async () => {
    interaction("network", "general", "Synthetic working group preparation");
    world.store.searchMatchesOnLaterPages = 3;
    const searched = await world.recordsFor(accessCallerFor(reader)).search("working group");
    expect(searched.status === "success" && searched.value.count).toBe(1);
  });

  it("fr_029 a hit the user may not see is in neither the hits nor the total, whatever the store's total says", async () => {
    interaction("network", "general", "Synthetic working group preparation");
    interaction("network", "restricted", "Synthetic working group follow-up");
    world.store.searchMatchesOnLaterPages = 2;
    const searched = await world.recordsFor(accessCallerFor(generalReader)).search("working group");
    expect(searched.status === "success" && searched.value.hits).toHaveLength(1);
    expect(searched.status === "success" && searched.value.count).toBe(1);
  });
});

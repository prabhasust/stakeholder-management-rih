// T082 (T-LOG-07, T-LOG-12, T-LOG-13; FR-017): what happens when the access log cannot be written.
// In normal running a read holding a sensitive or restricted record that must be logged, an export and a change get
// log_unavailable with nothing returned or changed and nothing held. A general read logged only for a ring-fenced
// scope or an opinion field is answered and its entry held, at most 50; the 51st fails closed. Once the log is back
// the held entries are written once each, with lateWrite=true. A change writes its entry before the store call, and a
// store failure after it adds a `failed` entry. The settings change is proved through its route (T065, normal mode).
// The scope change is proved through its route over the real records mock: its entry is written inside the store's
// own step (RS-14), so a log that cannot be written leaves the record, its children and its links unchanged.
// Synthetic data only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { accessCallerFor, AccessWorld } from "../support/access-world";
import { fakeTokenFor, startAccessBackend } from "../support/access-backend";
import { arrangeScenarioFive } from "../support/scope-change-fixtures";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
/** A retail-facing engager cleared to restricted; retail-facing is the ring-fenced scope in the seeded settings. */
const retailEngager = key.seededHubUsers.find((user) => user.personaKey === "engager" && user.clearance["retail-facing"] === "restricted")!;
/** A network engager cleared to restricted; network is not ring-fenced. */
const networkEngager = key.seededHubUsers.find((user) => user.personaKey === "engager" && user.clearance.network === "restricted")!;

let world: AccessWorld;
beforeEach(() => { world = new AccessWorld(); });

const interaction = (owner: SeededHubUserEntry, scope: string, sensitivity: string) => world.store.put("interaction", {
  scope, sensitivity, responsiblePerson: owner.hubUserId, subject: "Synthetic meeting", interactionType: "meeting",
  occurredAt: "2026-01-05T00:00:00.000Z", status: "draft",
});
const lateEntries = () => world.log.entries.filter((entry) => String(entry.detail).includes("lateWrite=true"));

describe("T-LOG-07 log down in normal running: nothing is returned or changed", () => {
  it("refuses a restricted read, a sensitive read in a ring-fenced scope, an export and a change, holding nothing", async () => {
    const restricted = interaction(networkEngager, "network", "restricted");
    const fencedSensitive = interaction(retailEngager, "retail-facing", "sensitive");
    world.log.unavailable = true;

    const restrictedRead = await world.recordsFor(accessCallerFor(networkEngager)).read("interaction", restricted);
    expect(restrictedRead.status === "failure" && restrictedRead.error.category).toBe("log_unavailable");
    const sensitiveRead = await world.recordsFor(accessCallerFor(retailEngager)).read("interaction", fencedSensitive);
    expect(sensitiveRead.status === "failure" && sensitiveRead.error.category).toBe("log_unavailable");
    const exported = await world.recordsFor(accessCallerFor(networkEngager)).exportRows("interaction", {});
    expect(exported.status === "failure" && exported.error.category).toBe("log_unavailable");

    const writesBefore = world.store.writeCalls();
    const changed = await world.recordsFor(accessCallerFor(networkEngager)).update("interaction", restricted, "1", { subject: "Changed" });
    expect(changed.status === "failure" && changed.error.category).toBe("log_unavailable");
    expect(world.store.writeCalls()).toBe(writesBefore);

    // Nothing was held: once the log is back, one write adds exactly its own entry.
    world.log.unavailable = false;
    await world.recordsFor(accessCallerFor(networkEngager)).read("interaction", restricted);
    expect(lateEntries()).toEqual([]);
  });
});

describe("T-LOG-12 general reads logged only for a ring-fenced scope are held, at most 50", () => {
  it("answers and holds 50, fails the 51st closed, then writes the 50 once each with lateWrite=true", async () => {
    const general = interaction(retailEngager, "retail-facing", "general");
    world.log.unavailable = true;
    for (let index = 0; index < 50; index += 1) {
      const read = await world.recordsFor(accessCallerFor(retailEngager, `req-${index}`)).read("interaction", general);
      expect(read.status, `read ${index}`).toBe("success");
    }
    const fiftyFirst = await world.recordsFor(accessCallerFor(retailEngager, "req-50")).read("interaction", general);
    expect(fiftyFirst.status === "failure" && fiftyFirst.error.category).toBe("log_unavailable");
    expect(world.logDiagnostics).toEqual(["queue_full"]);

    world.log.unavailable = false;
    expect((await world.recordsFor(accessCallerFor(retailEngager, "req-after")).read("interaction", general)).status).toBe("success");
    expect(lateEntries()).toHaveLength(50);
    expect(new Set(lateEntries().map((entry) => entry.id)).size).toBe(50);
    await world.recordsFor(accessCallerFor(retailEngager, "req-after-2")).read("interaction", general);
    expect(lateEntries()).toHaveLength(50);
  });
});

describe("T-LOG-13 a change is logged before the store call, and a failed store call adds a failed entry", () => {
  it("writes the allowed entry first, then a failed entry when the store fails", async () => {
    const own = interaction(networkEngager, "network", "general");
    world.store.writesFail = true;
    const changed = await world.recordsFor(accessCallerFor(networkEngager)).update("interaction", own, "1", { subject: "Changed" });
    expect(changed.status).toBe("failure");
    const edits = world.log.entries.filter((entry) => entry.action === "edit");
    expect(edits.map((entry) => entry.outcome)).toEqual(["allowed", "failed"]);
  });

  // pr review "Worth fixing" 2 (RD-23, FR-017): a `failed` entry that cannot be written is not passed over in silence.
  it("fr_017 when the failed entry itself cannot be written, a log_unavailable diagnostic is recorded", async () => {
    const own = interaction(networkEngager, "network", "general");
    world.store.writesFail = true;
    // The allowed entry is the one entry the log takes; the failed entry after the store call cannot be written.
    world.log.acceptsAtMost = 1;
    const changed = await world.recordsFor(accessCallerFor(networkEngager, "req-failed-entry")).update("interaction", own, "1", { subject: "Changed" });
    expect(changed.status === "failure" && changed.error.category).toBe("unavailable");
    expect(world.log.entries.map((entry) => entry.outcome)).toEqual(["allowed"]);
    expect(world.diagnostics).toContain(JSON.stringify({ diagnostic: "log_unavailable", requestId: "req-failed-entry" }));
  });
});

describe("T-LOG-07 a scope change while the log cannot be written", () => {
  /** An S&E lead holding both scopes and cleared to restricted, so the change itself is allowed. */
  const lead = key.seededHubUsers.find((user) => user.roles.includes("se_lead") && user.clearance.network === "restricted")!;

  it("answers 503 log_unavailable, changes nothing and sends no event", async () => {
    const backend = await startAccessBackend();
    try {
      const arranged = await arrangeScenarioFive(backend.records);
      const { runId } = backend.records.run;
      const positionBefore = backend.records.mock.readRow(runId, "srih_positions", arranged.positionId);
      const linkBefore = backend.records.mock.readRow(runId, "srih_links", arranged.linkToNetworkPerson);
      backend.records.mock.setWritable(runId, "srih_accesslogentries", false);

      const reply = await backend.backend.request(`/api/v1/records/position/${arranged.positionId}/scope-change`, {
        method: "POST",
        headers: { authorization: `Bearer ${fakeTokenFor(lead)}`, "content-type": "application/json", "idempotency-key": randomUUID() },
        body: JSON.stringify({ version: arranged.positionVersion, scope: "retail-facing", sensitivity: "sensitive" }),
      });

      expect(reply.status).toBe(503);
      expect(reply.json()).toMatchObject({ type: "urn:srih:problem:log_unavailable" });
      expect(backend.records.mock.readRow(runId, "srih_positions", arranged.positionId)).toEqual(positionBefore);
      expect(backend.records.mock.readRow(runId, "srih_links", arranged.linkToNetworkPerson)).toEqual(linkBefore);
      expect(backend.events).toEqual([]);
    } finally {
      await backend.close();
    }
  }, 60_000);
});

describe("T-LOG-07 a settings change in normal running while the log cannot be written", () => {
  const administrator = key.seededHubUsers.find((user) => user.personaKey === "hub-administrator")!;

  it("answers 503 log_unavailable, saves nothing and sends no event", async () => {
    const backend = await startAccessBackend();
    try {
      const bearer = `Bearer ${fakeTokenFor(administrator)}`;
      const view = await backend.backend.request("/api/v1/access/settings", { headers: { authorization: bearer } });
      expect(view.status).toBe(200);
      const { settings, versions } = view.json() as { settings: Record<string, unknown>; versions: Record<string, string> };
      backend.records.mock.setWritable(backend.records.run.runId, "srih_accesslogentries", false);

      const reply = await backend.backend.request("/api/v1/access/settings/access.ringFencedScopes", {
        method: "PUT",
        headers: { authorization: bearer, "content-type": "application/json", "if-match": versions["access.ringFencedScopes"], "idempotency-key": randomUUID() },
        body: JSON.stringify({ value: settings["access.ringFencedScopes"] }),
      });

      expect(reply.status).toBe(503);
      expect(reply.json()).toMatchObject({ type: "urn:srih:problem:log_unavailable" });
      backend.records.mock.setWritable(backend.records.run.runId, "srih_accesslogentries", true);
      const after = await backend.backend.request("/api/v1/access/settings", { headers: { authorization: bearer } });
      expect((after.json() as { versions: Record<string, string> }).versions).toEqual(versions);
      expect(backend.events).toEqual([]);
    } finally {
      await backend.close();
    }
  }, 60_000);
});

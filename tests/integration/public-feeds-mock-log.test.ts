// T020: the request log, status view and description of both mocks (T-MCK-01, T-MCK-02, T-MCK-03; FR-022;
// SIM-MCK-07, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15, SIM-MCK-17, NFR-002). "Mock log" is each mock's own per-run log,
// never F-002's capped one: it has no limit and holds names only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { describePublicFeedsMock } from "../../mocks/sys-013-public-feeds/description";
import { describeConsultationPortalMock } from "../../mocks/sys-023-consultation-portal/description";
import {
  FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, PROBE_PERSONA_ID, SEEDED_LODGER_ID, TEST_PERSONA_ID,
  daysFromT, startPublicSources, type PublicSourcesHarness,
} from "../helpers/public-sources-harness";

const ORG = "City and Environment Directorate";
const SINCE = encodeURIComponent(daysFromT(-30).toISOString());
// A value a caller sends; none of these may appear in a log (SIM-MCK-10).
const VALUE_IN_QUERY = "valueinquery12345";
const VALUE_IN_HEADER = "valueinheader12345";
const VALUE_IN_BODY = "valueinbody12345";

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

interface LogEntry {
  sequence: number; requestIdentifier: string; method: string; path: string; parameterNames: string[]; headerNames: string[];
  bodyFieldNames: string[]; persona: string; status: number; origin: string;
}
interface StatusView { requests: LogEntry[]; unattributedRequests: LogEntry[]; counts: Record<string, number>; faultMode: string; feedMode?: string }

describe("T-MCK-01 the feeds mock's log (FR-022)", () => {
  it("holds one entry for each of 150 requests, refused and faulted ones included, with names only", async () => {
    const run = harness.newRun("feeds");
    const reader = run.token(FEEDS_SERVICE_PERSONA_ID);
    const people = `/directory/people?org=${encodeURIComponent(ORG)}&changedSince=${SINCE}`;

    for (let count = 0; count < 50; count += 1) await harness.call(run, "GET", people, reader);
    for (let count = 0; count < 50; count += 1) await harness.call(run, "GET", people, run.token(PROBE_PERSONA_ID));
    for (let count = 0; count < 25; count += 1) await harness.call(run, "GET", `${people}&colour=${VALUE_IN_QUERY}`, reader);
    harness.setFault(run, "down");
    for (let count = 0; count < 25; count += 1) await harness.call(run, "GET", people, reader);
    harness.setFault(run, "none");

    const log = harness.feedsMock.requestLog(run.runId);
    expect(log).toHaveLength(150);
    expect(log.map((entry) => entry.sequence)).toEqual(Array.from({ length: 150 }, (_, index) => index + 1));
    expect(log.filter((entry) => entry.status === 200)).toHaveLength(50);
    expect(log.filter((entry) => entry.status === 403)).toHaveLength(50);
    expect(log.filter((entry) => entry.status === 400)).toHaveLength(25);
    expect(log.filter((entry) => entry.status === 503)).toHaveLength(25);
    expect(log[0]).toMatchObject({ method: "GET", path: "/directory/people", persona: FEEDS_SERVICE_PERSONA_ID, origin: "service_identity" });
    expect(log[0].requestIdentifier).toMatch(/^[0-9a-f-]{36}$/);
    expect(log[0].parameterNames).toEqual(["org", "changedSince"]);
    expect(log[50]).toMatchObject({ persona: PROBE_PERSONA_ID, origin: "other_persona", status: 403 });
  });

  it("shows an added unknown header, query parameter and body field by name and never their values", async () => {
    const run = harness.newRun("feeds");
    const reader = run.token(FEEDS_SERVICE_PERSONA_ID);
    const tester = run.token(TEST_PERSONA_ID);
    await harness.call(run, "GET", `/directory/people?org=${encodeURIComponent(ORG)}&changedSince=${SINCE}&colour=${VALUE_IN_QUERY}`, reader, {
      headers: { "x-added-header": VALUE_IN_HEADER },
    });
    await harness.call(run, "PUT", "/directory/feed-mode", tester, { body: { mode: "normal", extraField: VALUE_IN_BODY } });

    const log = harness.feedsMock.requestLog(run.runId);
    expect(log[0].parameterNames).toContain("colour");
    expect(log[0].headerNames).toContain("x-added-header");
    expect(log[1].bodyFieldNames).toEqual(["mode", "extraField"]);
    expect(log[1].persona).toBe(TEST_PERSONA_ID);
    expect(log[1].origin).toBe("test_persona");
    const text = JSON.stringify(log);
    for (const value of [VALUE_IN_QUERY, VALUE_IN_HEADER, VALUE_IN_BODY, reader]) expect(text).not.toContain(value);
  });

  it("lists a request no run could be found for apart, as unauthenticated", async () => {
    const run = harness.newRun("feeds");
    await harness.call(run, "GET", "/status", undefined);
    const unattributed = harness.feedsMock.unattributedRequests();
    expect(unattributed.at(-1)).toMatchObject({ path: "/status", persona: "none", status: 401, origin: "unauthenticated" });
    expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(0);
  });

  it("shows counts, fault mode and feed mode on /status, and empties the log on reset", async () => {
    const run = harness.newRun("feeds");
    const tester = run.token(TEST_PERSONA_ID);
    await harness.call(run, "PUT", "/directory/feed-mode", tester, { body: { mode: "person_not_in_hub" } });
    const view = (await harness.call(run, "GET", "/status", tester)).body as StatusView;
    expect(view).toMatchObject({ feedMode: "person_not_in_hub", faultMode: "none" });
    // F-045 (T035) adds two seeded policy items (720003, 720004) and one seeded consultation (730004).
    expect(view.counts.policyItems).toBe(4);
    expect(view.counts.consultations).toBe(3);
    expect(view.counts.directoryChanges).toBeGreaterThan(40);
    expect(view.requests).toHaveLength(1);

    expect(harness.manager.reset(run.runId, TEST_PERSONA_ID)).toBe(true);
    expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(0);
  });
});

describe("T-MCK-01 the portal mock's log (FR-022, DEC-F037-16)", () => {
  it("holds one entry for each of 150 requests and no receipt identifier", async () => {
    const run = harness.newRun("portal");
    const reader = run.token(PORTAL_SERVICE_PERSONA_ID);
    const lodger = run.token(SEEDED_LODGER_ID);
    const marked = "A reply. SIMULATED DATA – NOT A REAL COMMUNICATION";

    for (let count = 0; count < 50; count += 1) await harness.call(run, "GET", "/gov/submissions/RCPT-740001XX", reader);
    for (let count = 0; count < 25; count += 1) {
      await harness.call(run, "POST", "/gov/submissions", lodger, { body: { consultationItemId: "PACK-ITEM-730001", text: marked }, headers: { "Idempotency-Key": randomUUID() } });
    }
    for (let count = 0; count < 25; count += 1) {
      await harness.call(run, "POST", "/gov/submissions", reader, { body: { consultationItemId: "PACK-ITEM-730001", text: marked }, headers: { "Idempotency-Key": randomUUID() } });
    }
    for (let count = 0; count < 25; count += 1) await harness.call(run, "GET", "/gov/submissions/RCPT-740001XX", lodger);
    harness.setFault(run, "throttled");
    for (let count = 0; count < 25; count += 1) await harness.call(run, "GET", "/gov/submissions/RCPT-740001XX", reader);

    const log = harness.portalMock.requestLog(run.runId);
    expect(log).toHaveLength(150);
    expect(log.filter((entry) => entry.origin === "service_identity" && entry.status === 429)).toHaveLength(25);
    expect(log.filter((entry) => entry.origin === "seeded_user" && entry.status === 201)).toHaveLength(25);
    expect(log.filter((entry) => entry.path === "/gov/submissions" && entry.status === 403)).toHaveLength(25);
    expect(JSON.stringify(log)).not.toContain("RCPT-");
    expect(log[0].path).toBe("/gov/submissions/{receiptId}");
    expect(log[50].bodyFieldNames).toEqual(["consultationItemId", "text"]);
    expect(log[50].headerNames).toContain("idempotency-key");
  });

  it("redacts the receipt identifier in the unattributed list too, and empties the log on reset", async () => {
    const run = harness.newRun("portal");
    await harness.call(run, "GET", "/gov/submissions/RCPT-740001XX", undefined);
    expect(JSON.stringify(harness.portalMock.unattributedRequests())).not.toContain("RCPT-");

    await harness.call(run, "GET", "/status", run.token(TEST_PERSONA_ID));
    expect(harness.manager.reset(run.runId, TEST_PERSONA_ID)).toBe(true);
    expect(harness.portalMock.requestLog(run.runId)).toHaveLength(0);
  });

  it("shows counts and the fault mode on /status", async () => {
    const run = harness.newRun("portal");
    const view = (await harness.call(run, "GET", "/status", run.token(TEST_PERSONA_ID))).body as StatusView;
    // F-045 (T035) adds the seeded submission 740004 to the two before it.
    expect(view).toMatchObject({ counts: { submissions: 3 }, faultMode: "none" });
  });
});

describe("T-MCK-02 each mock describes itself (SIM-MCK-17, FR-022)", () => {
  it.each([
    ["feeds", describePublicFeedsMock(), "SIM v1.5 section 5.4", "PF-01", "PF-10"],
    ["portal", describeConsultationPortalMock(), "SIM v1.5 section 5.5", "PP-01", "PP-09"],
  ])("states version 1.0.0, the SIM section copied and the review trigger (%s)", (_name, description, section, firstRule, lastRule) => {
    expect(description.mockVersion).toBe("1.0.0");
    expect(description.copies).toContain(section);
    expect(description.reviewTrigger).toMatch(/real .* approved/);
    expect(description.rules[0].ruleId).toBe(firstRule);
    expect(description.rules.at(-1)?.ruleId).toBe(lastRule);
    expect(description.leftOut.length).toBeGreaterThan(0);
  });

  it("gives /status the same version and SIM section as the description", async () => {
    const feeds = harness.newRun("feeds");
    const portal = harness.newRun("portal");
    const feedsView = (await harness.call(feeds, "GET", "/status", feeds.token(TEST_PERSONA_ID))).body as Record<string, unknown>;
    const portalView = (await harness.call(portal, "GET", "/status", portal.token(TEST_PERSONA_ID))).body as Record<string, unknown>;
    expect(feedsView).toMatchObject({ marker: "SIMULATED DATA", mockVersion: "1.0.0", copiesInterface: describePublicFeedsMock().copies });
    expect(portalView).toMatchObject({ marker: "SIMULATED DATA", mockVersion: "1.0.0", copiesInterface: describeConsultationPortalMock().copies });
  });
});

describe("T-MCK-03 the service persona may not use a test control (E-02)", () => {
  it("answers the reading identity 403 and the test persona 204 or 200", async () => {
    const feeds = harness.newRun("feeds");
    const portal = harness.newRun("portal");
    const setMode = (token: string) => harness.call(feeds, "PUT", "/directory/feed-mode", token, { body: { mode: "normal" } });
    const setStatus = (token: string) => harness.call(portal, "PUT", "/gov/submissions/RCPT-740001XX/status", token, { body: { status: "closed" } });

    expect((await setMode(feeds.token(FEEDS_SERVICE_PERSONA_ID))).status).toBe(403);
    expect((await setStatus(portal.token(PORTAL_SERVICE_PERSONA_ID))).status).toBe(403);
    expect((await harness.call(feeds, "GET", "/status", feeds.token(FEEDS_SERVICE_PERSONA_ID))).status).toBe(403);
    expect((await harness.call(portal, "GET", "/status", portal.token(PORTAL_SERVICE_PERSONA_ID))).status).toBe(403);

    expect((await setMode(feeds.token(TEST_PERSONA_ID))).status).toBe(204);
    expect((await setStatus(portal.token(TEST_PERSONA_ID))).status).toBe(204);
    expect((await harness.call(feeds, "GET", "/status", feeds.token(TEST_PERSONA_ID))).status).toBe(200);
    expect((await harness.call(portal, "GET", "/status", portal.token(TEST_PERSONA_ID))).status).toBe(200);
  });
});
